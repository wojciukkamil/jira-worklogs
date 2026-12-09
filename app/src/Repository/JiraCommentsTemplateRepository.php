<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\JiraCommentsTemplate;
use App\Enum\JiraCommentsTemplateKey;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<JiraCommentsTemplate>
 */
class JiraCommentsTemplateRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, JiraCommentsTemplate::class);
    }

    /**
     * @return list<JiraCommentsTemplate>
     */
    public function findAllOrdered(): array
    {
        $order = array_map(static fn (JiraCommentsTemplateKey $k): string => $k->value, JiraCommentsTemplateKey::cases());
        $items = $this->findAll();
        usort($items, static fn (JiraCommentsTemplate $a, JiraCommentsTemplate $b): int => array_search($a->getKey()->value, $order, true) <=> array_search($b->getKey()->value, $order, true));

        return $items;
    }

    /**
     * Zapytanie dla DataTables (server-side): globalne wyszukiwanie, filtry kolumn, sortowanie, paginacja.
     *
     * @param array<string, string> $columnFilters mapa: kolumna => fraza
     *
     * @return array{items: list<JiraCommentsTemplate>, total: int, filtered: int}
     */
    public function findForDataTable(string $search, array $columnFilters, string $orderColumn, string $orderDir, int $start, int $length): array
    {
        // Natywny SQL (PostgreSQL): daty filtrowane jako tekst 'YYYY-MM-DD HH24:MI'.
        $expressions = [
            'key' => 'LOWER("key")',
            'message' => 'LOWER(message)',
            'createdAt' => "to_char(created_at, 'YYYY-MM-DD HH24:MI')",
            'updatedAt' => "to_char(updated_at, 'YYYY-MM-DD HH24:MI')",
        ];
        $table = 'jira_comments_template';
        $connection = $this->getEntityManager()->getConnection();

        $like = static fn (string $v): string => '%' . addcslashes(mb_strtolower($v), '\\%_') . '%';
        $where = [];
        $params = [];
        if ('' !== $search) {
            $or = [];
            foreach ($expressions as $expr) {
                $or[] = "$expr LIKE :search";
            }
            $where[] = '(' . implode(' OR ', $or) . ')';
            $params['search'] = $like($search);
        }
        $i = 0;
        foreach ($columnFilters as $column => $value) {
            if ('' === $value || !isset($expressions[$column])) {
                continue;
            }
            $where[] = "{$expressions[$column]} LIKE :f$i";
            $params["f$i"] = $like($value);
            ++$i;
        }
        $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';

        $total = (int) $connection->fetchOne("SELECT COUNT(*) FROM $table");
        $filtered = (int) $connection->fetchOne("SELECT COUNT(*) FROM $table$whereSql", $params);

        $orderSql = match ($orderColumn) {
            'message' => 'message',
            'createdAt' => 'created_at',
            'updatedAt' => 'updated_at',
            default => '"key"',
        };
        $sql = "SELECT id FROM $table$whereSql ORDER BY $orderSql " . ('desc' === $orderDir ? 'DESC' : 'ASC') . ', id ASC';
        $limit = $length > 0 ? min($length, 100) : 10;
        $ids = $connection->fetchFirstColumn($sql . ' LIMIT ' . $limit . ' OFFSET ' . max(0, $start), $params);

        $byId = [];
        if ($ids) {
            foreach ($this->findBy(['id' => $ids]) as $item) {
                $byId[$item->getId()] = $item;
            }
        }
        $items = array_values(array_filter(array_map(static fn ($id) => $byId[(int) $id] ?? null, $ids)));

        return ['items' => $items, 'total' => $total, 'filtered' => $filtered];
    }

    /**
     * Klucze nieużyte jeszcze przez żaden szablon (oraz klucz edytowanego szablonu).
     *
     * @return list<JiraCommentsTemplateKey>
     */
    public function findAvailableKeys(?JiraCommentsTemplate $current = null): array
    {
        $used = array_map(static fn (JiraCommentsTemplate $t): string => $t->getKey()->value, $this->findAll());

        return array_values(array_filter(
            JiraCommentsTemplateKey::cases(),
            static fn (JiraCommentsTemplateKey $k): bool => $k === $current?->getKey() || !in_array($k->value, $used, true)
        ));
    }

    /**
     * Dane dla list rozwijanych w formularzach czasu pracy.
     *
     * @return list<array{key: string, message: string}>
     */
    public function findForSelect(): array
    {
        return array_map(
            static fn (JiraCommentsTemplate $t): array => ['key' => $t->getKey()->value, 'message' => $t->getMessage()],
            $this->findAllOrdered()
        );
    }
}
