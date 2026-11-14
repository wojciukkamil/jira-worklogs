<?php

declare(strict_types=1);

namespace App\Service;

use InvalidArgumentException;
use PDO;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Odczyt danych analitycznych z bazy MSSQL, osobnej dla każdego środowiska:
 * DATABASE_URL_SZYNSZYL_TESTING / DATABASE_URL_SZYNSZYL_STAGING (np. sqlsrv://user:pass@host:1433/database).
 * Wymaga rozszerzenia pdo_sqlsrv.
 */
class AnaliseRepository
{
    /** @var array<string, PDO> */
    private array $connections = [];

    public function __construct(
        #[Autowire('%env(default::DATABASE_URL_SZYNSZYL_TESTING)%')]
        private readonly ?string $testingUrl,
        #[Autowire('%env(default::DATABASE_URL_SZYNSZYL_STAGING)%')]
        private readonly ?string $stagingUrl
    ) {}

    public const ENVIRONMENTS = ['testing', 'staging'];

    public const SOURCES = [
        'polisowanie' => 'cron.job_contract_renewals',
        'ofertowanie' => 'cron.job_calculation_renewals',
    ];

    private const FROM = <<<'SQL'
        FROM contracts.contracts AS c
        INNER JOIN dbo.prints AS p WITH (NOLOCK) ON c.print_id = p.print_id
        INNER JOIN tariffs_tariffs.tariff_versions AS tv ON c.tariff_version_id = tv.tariff_version_id
        INNER JOIN tariffs_tariffs.tariffs AS t ON tv.tariff_id = t.tariff_id
        INNER JOIN [contract_renewals].[calculation_auto_renewals] AS car ON car.contract_id = c.contract_id
        INNER JOIN %s AS jcr ON jcr.cr_car_id = car.car_id
        INNER JOIN [contract_renewals].[calculation_auto_renewal_states] AS cars ON cars.car_state_id = car.car_state_id
        SQL;

    private const GROUPS = [
        'state' => 'cars.car_state_name',
        'policy' => 't.tariff_name',
        'version' => 'tv.tariff_version_name',
    ];

    /**
     * Czas trwania (w sekundach) liczony z cn_job_date_start i cn_job_date_stop.
     *
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string} $filters
     *
     * @return list<array{date: string, duration: float}>
     */
    public function fetchJobs(string $source, array $filters = []): array
    {
        $sql = 'SELECT CONVERT(varchar(10), CAST(jcr.cn_job_date_start AS date), 23) AS date,
                       DATEDIFF_BIG(MILLISECOND, jcr.cn_job_date_start, jcr.cn_job_date_stop) / 1000.0 AS duration '
            . $this->from($source)
            . ' WHERE jcr.cn_job_date_start IS NOT NULL
                  AND jcr.cn_job_date_stop IS NOT NULL
                  AND jcr.cn_job_date_stop >= jcr.cn_job_date_start';

        [$filter, $params] = $this->filters($filters);
        $sql .= $filter . ' ORDER BY jcr.cn_job_date_start';

        $statement = $this->connection($filters)->prepare($sql);
        $statement->execute($params);

        return array_map(
            static fn (array $row): array => ['date' => (string) $row['date'], 'duration' => (float) $row['duration']],
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Liczba rekordów pogrupowana po statusie (cars.car_state_name), nazwie polisy lub jej wersji.
     *
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string} $filters
     *
     * @return list<array{name: string, count: int}>
     */
    public function fetchGroupCounts(string $dimension, string $source, array $filters = []): array
    {
        if (!isset(self::GROUPS[$dimension])) {
            throw new InvalidArgumentException('Nieznany sposób grupowania.');
        }
        $column = self::GROUPS[$dimension];

        $sql = "SELECT ISNULL($column, '(brak)') AS name, COUNT(*) AS cnt "
            . $this->from($source)
            . ' WHERE jcr.cn_job_date_start IS NOT NULL';

        [$filter, $params] = $this->filters($filters);
        $sql .= $filter . " GROUP BY $column ORDER BY cnt DESC";

        $statement = $this->connection($filters)->prepare($sql);
        $statement->execute($params);

        return array_map(
            static fn (array $row): array => ['name' => (string) $row['name'], 'count' => (int) $row['cnt']],
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Wartości do filtrów: nazwy polis oraz wersje (zawężone do wybranej polisy).
     *
     * @return array{policies: list<string>, versions: list<string>}
     */
    public function fetchFilterOptions(string $source, array $filters = []): array
    {
        $policy = $filters['policy'] ?? null;
        $from = $this->from($source);
        $pdo = $this->connection($filters);

        $policies = $pdo->query(
            'SELECT DISTINCT t.tariff_name AS value ' . $from . ' WHERE t.tariff_name IS NOT NULL ORDER BY value'
        )->fetchAll(PDO::FETCH_COLUMN);

        $sql = 'SELECT DISTINCT tv.tariff_version_name AS value ' . $from . ' WHERE tv.tariff_version_name IS NOT NULL';
        $params = [];
        if ($policy !== null) {
            $sql .= ' AND t.tariff_name = :policy';
            $params['policy'] = $policy;
        }
        $statement = $pdo->prepare($sql . ' ORDER BY value');
        $statement->execute($params);

        return [
            'policies' => array_map('strval', $policies),
            'versions' => array_map('strval', $statement->fetchAll(PDO::FETCH_COLUMN)),
        ];
    }

    private function from(string $source): string
    {
        if (!isset(self::SOURCES[$source])) {
            throw new InvalidArgumentException('Nieznane źródło danych.');
        }

        return sprintf(self::FROM, self::SOURCES[$source]);
    }

    /**
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string} $filters
     *
     * @return array{0: string, 1: array<string, string>}
     */
    private function filters(array $filters): array
    {
        $sql = '';
        $params = [];

        if (!empty($filters['from'])) {
            $sql .= ' AND jcr.cn_job_date_start >= CAST(:dateFrom AS date)';
            $params['dateFrom'] = $filters['from'];
        }
        if (!empty($filters['to'])) {
            $sql .= ' AND jcr.cn_job_date_start < DATEADD(DAY, 1, CAST(:dateTo AS date))';
            $params['dateTo'] = $filters['to'];
        }
        if (!empty($filters['policy'])) {
            $sql .= ' AND t.tariff_name = :policy';
            $params['policy'] = $filters['policy'];
        }
        if (!empty($filters['version'])) {
            $sql .= ' AND tv.tariff_version_name = :version';
            $params['version'] = $filters['version'];
        }

        return [$sql, $params];
    }

    private function connection(array $filters): PDO
    {
        $environment = (string) ($filters['environment'] ?? '');
        if (!in_array($environment, self::ENVIRONMENTS, true)) {
            throw new InvalidArgumentException('Nieznane środowisko.');
        }
        if (isset($this->connections[$environment])) {
            return $this->connections[$environment];
        }

        $url = $environment === 'testing' ? $this->testingUrl : $this->stagingUrl;
        $variable = 'DATABASE_URL_SZYNSZYL_' . strtoupper($environment);
        if ($url === null || $url === '') {
            throw new InvalidArgumentException("Brak konfiguracji $variable.");
        }

        $parts = parse_url($url);
        if ($parts === false || !isset($parts['host'], $parts['path'])) {
            throw new InvalidArgumentException("Nieprawidłowy $variable.");
        }

        $dsn = sprintf(
            'sqlsrv:Server=%s,%d;Database=%s;TrustServerCertificate=1',
            $parts['host'],
            $parts['port'] ?? 1433,
            ltrim($parts['path'], '/')
        );

        return $this->connections[$environment] = new PDO(
            $dsn,
            isset($parts['user']) ? rawurldecode($parts['user']) : null,
            isset($parts['pass']) ? rawurldecode($parts['pass']) : null,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
    }
}
