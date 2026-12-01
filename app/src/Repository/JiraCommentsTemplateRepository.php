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
