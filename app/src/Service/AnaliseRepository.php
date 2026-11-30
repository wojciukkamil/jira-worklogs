<?php

declare(strict_types=1);

namespace App\Service;

use InvalidArgumentException;
use PDO;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Odczyt danych analitycznych z bazy MSSQL, osobnej dla każdego środowiska:
 * DATABASE_URL_SZYNSZYL_TESTING / _STAGING / _PRODUCTION (np. sqlsrv://user:pass@host:1433/database).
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
        private readonly ?string $stagingUrl,
        #[Autowire('%env(default::DATABASE_URL_SZYNSZYL_PRODUCTION)%')]
        private readonly ?string $productionUrl,
        private readonly LoggerInterface $logger
    ) {}

    public const ENVIRONMENTS = ['testing', 'staging', 'production'];

    /**
     * Środowiska, dla których ustawiono DATABASE_URL_SZYNSZYL_*.
     *
     * @return list<string>
     */
    public function availableEnvironments(): array
    {
        return array_values(array_filter(
            self::ENVIRONMENTS,
            fn (string $env): bool => $this->environmentUrl($env) !== null && $this->environmentUrl($env) !== ''
        ));
    }

    public const SOURCES = [
        'polisowanie' => 'cron.job_contract_renewals',
        'ofertowanie' => 'cron.job_calculation_renewals',
    ];

    private const FROM = <<<'SQL'
        FROM contracts.calculations AS c
        INNER JOIN contract_renewals.calculation_auto_renewals AS car ON car.calculation_id = c.calculation_id AND car.car_state_id NOT IN (2)
        LEFT JOIN contract_renewals.calculation_auto_renewal_states AS cars ON cars.car_state_id = car.car_state_id
        LEFT JOIN contracts.contracts AS cc ON cc.contract_id = car.contract_id
        LEFT JOIN dbo.prints AS p WITH (NOLOCK) ON cc.print_id = p.print_id
        LEFT JOIN tariffs_tariffs.tariff_versions AS tv ON c.tariff_version_id = tv.tariff_version_id
        LEFT JOIN tariffs_tariffs.tariffs AS t ON tv.tariff_id = t.tariff_id
        INNER JOIN %s AS jcr ON jcr.cr_car_id = car.car_id
        SQL;

    /** Wspólny warunek dla wykresu, listy, kart zliczeń i opcji filtrów: tylko zakończone zadania. */
    private const COMPLETE_JOB = 'jcr.cn_job_date_start IS NOT NULL
        AND jcr.cn_job_date_stop IS NOT NULL
        AND jcr.cn_job_date_stop >= jcr.cn_job_date_start';

    private const GROUPS = [
        'state' => 'cars.car_state_name',
        'policy' => 't.tariff_name',
        'version' => 'tv.tariff_version_name',
    ];

    /**
     * Czas trwania (w sekundach) liczony z cn_job_date_start i cn_job_date_stop.
     *
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string, state?: ?string, hour?: ?string} $filters
     *
     * @return list<array{date: string, hour: int, number: string, duration: float}>
     */
    public function fetchJobs(string $source, array $filters = []): array
    {
        $sql = 'SELECT CONVERT(varchar(10), CAST(jcr.cn_job_date_start AS date), 23) AS date,
                       DATEPART(HOUR, jcr.cn_job_date_start) AS hour,
                       ISNULL(CAST(p.print_number AS varchar(100)), \'(brak)\') AS number,
                       DATEDIFF_BIG(MILLISECOND, jcr.cn_job_date_start, jcr.cn_job_date_stop) / 1000.0 AS duration '
            . $this->from($source)
            . ' WHERE ' . self::COMPLETE_JOB;

        [$filter, $params] = $this->filters($filters);
        $sql .= $filter . ' ORDER BY jcr.cn_job_date_start';

        $statement = $this->connection($filters)->prepare($sql);
        $statement->execute($params);

        return array_map(
            static fn (array $row): array => ['date' => (string) $row['date'], 'hour' => (int) $row['hour'], 'number' => (string) $row['number'], 'duration' => (float) $row['duration']],
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Wyrażenia SQL kolumn listingu (kolejność = kolejność kolumn w DataTables).
     */
    public const LIST_COLUMNS = [
        'contract_id' => 'car.contract_id',
        'car_id' => 'car.car_id',
        'print_number' => 'p.print_number',
        'policy' => 't.tariff_name',
        'version' => 'tv.tariff_version_name',
        'state' => 'cars.car_state_name',
        'start' => 'jcr.cn_job_date_start',
        'stop' => 'jcr.cn_job_date_stop',
        'duration' => 'DATEDIFF_BIG(MILLISECOND, jcr.cn_job_date_start, jcr.cn_job_date_stop)',
    ];

    /**
     * Listing rekordów (server-side dla DataTables): wyszukiwanie, sortowanie i paginacja w SQL.
     *
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string, state?: ?string, hour?: ?string} $filters
     *
     * @return array{total: int, filtered: int, rows: list<array<string, mixed>>, durationLow: ?float, durationHigh: ?float}
     */
    public function fetchList(
        string $source,
        array $filters,
        int $start,
        int $length,
        string $search,
        string $orderBy,
        string $orderDir
    ): array {
        if (!isset(self::LIST_COLUMNS[$orderBy])) {
            $orderBy = 'start';
        }
        $orderDir = strtolower($orderDir) === 'desc' ? 'DESC' : 'ASC';
        $start = max(0, $start);
        $length = min(max(1, $length), 500);

        $from = $this->from($source);
        $pdo = $this->connection($filters);
        [$filter, $params] = $this->filters($filters);
        $where = ' WHERE ' . self::COMPLETE_JOB . $filter;

        $count = function (string $extraWhere, array $extraParams) use ($pdo, $from, $where, $params): int {
            $statement = $pdo->prepare('SELECT COUNT(*) ' . $from . $where . $extraWhere);
            $statement->execute($params + $extraParams);

            return (int) $statement->fetchColumn();
        };

        $searchWhere = '';
        $searchParams = [];
        $search = trim($search);
        if ($search !== '') {
            $parts = [];
            $i = 0;
            foreach (self::LIST_COLUMNS as $key => $expression) {
                $expression = match ($key) {
                    'duration' => 'CAST(' . $expression . ' / 1000.0 AS varchar(40))',
                    'start', 'stop' => 'CONVERT(varchar(19), ' . $expression . ', 120)',
                    default => 'CAST(' . $expression . ' AS nvarchar(200))',
                };
                $parts[] = $expression . ' LIKE :s' . $i;
                $searchParams['s' . $i++] = '%' . strtr($search, ['[' => '[[]', '%' => '[%]', '_' => '[_]']) . '%';
            }
            $searchWhere = ' AND (' . implode(' OR ', $parts) . ')';
        }

        // Progi kolorów: 1/3 i 2/3 rozkładu czasów (percentyle), odporne na pojedyncze skrajne wartości
        $range = $pdo->prepare(
            'SELECT TOP 1
                PERCENTILE_CONT(1.0 / 3) WITHIN GROUP (ORDER BY d) OVER () AS p_low,
                PERCENTILE_CONT(2.0 / 3) WITHIN GROUP (ORDER BY d) OVER () AS p_high
             FROM (SELECT ' . self::LIST_COLUMNS['duration'] . ' / 1000.0 AS d '
            . $from . $where . ') AS x'
        );
        $range->execute($params);
        [$min, $max] = $range->fetch(PDO::FETCH_NUM) ?: [null, null];

        $total = $count('', []);
        $filtered = $searchWhere === '' ? $total : $count($searchWhere, $searchParams);

        $select = [];
        foreach (self::LIST_COLUMNS as $key => $expression) {
            $select[] = match ($key) {
                'start', 'stop' => "CONVERT(varchar(19), $expression, 120) AS [$key]",
                'duration' => "$expression / 1000.0 AS [$key]",
                default => "$expression AS [$key]",
            };
        }

        $sql = 'SELECT ' . implode(', ', $select) . ' ' . $from . $where . $searchWhere
            . ' ORDER BY ' . self::LIST_COLUMNS[$orderBy] . ' ' . $orderDir . ($orderBy === 'car_id' ? '' : ', car.car_id')
            . sprintf(' OFFSET %d ROWS FETCH NEXT %d ROWS ONLY', $start, $length);
        $this->logger->info('Analise: zapytanie listy wznowień automatycznych z czasami wykonania', [
            'source' => $source,
            'sql' => $sql,
            'params' => $params + $searchParams,
        ]);
        $statement = $pdo->prepare($sql);
        $statement->execute($params + $searchParams);

        $rows = array_map(static function (array $row): array {
            $row['duration'] = $row['duration'] === null ? null : round((float) $row['duration'], 3);

            return $row;
        }, $statement->fetchAll(PDO::FETCH_ASSOC));

        return [
            'total' => $total,
            'filtered' => $filtered,
            'rows' => $rows,
            'durationLow' => $min === null ? null : (float) $min,
            'durationHigh' => $max === null ? null : (float) $max,
        ];
    }

    /**
     * Liczba rekordów pogrupowana po statusie (cars.car_state_name), nazwie polisy lub jej wersji.
     *
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string, state?: ?string, hour?: ?string} $filters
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
            . ' WHERE ' . self::COMPLETE_JOB;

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
     * Liczba rekordów per taryfa i wersja (z pominięciem filtrów taryfy i wersji).
     *
     * @return list<array{policy: string, version: string, count: int}>
     */
    public function fetchTariffCounts(string $source, array $filters = []): array
    {
        $sql = "SELECT ISNULL(t.tariff_name, '(brak)') AS policy, ISNULL(tv.tariff_version_name, '(brak)') AS version, COUNT(*) AS cnt "
            . $this->from($source)
            . ' WHERE ' . self::COMPLETE_JOB;

        [$filter, $params] = $this->filters($filters);
        $sql .= $filter . ' GROUP BY t.tariff_name, tv.tariff_version_name ORDER BY policy, cnt DESC';

        $statement = $this->connection($filters)->prepare($sql);
        $statement->execute($params);

        return array_map(
            static fn (array $row): array => ['policy' => (string) $row['policy'], 'version' => (string) $row['version'], 'count' => (int) $row['cnt']],
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Wartości do filtrów: nazwy polis oraz wersje (zawężone do wybranej polisy).
     *
     * @return array{states: list<string>, policies: list<string>, versions: list<string>}
     */
    public function fetchFilterOptions(string $source, array $filters = []): array
    {
        $from = $this->from($source);
        $pdo = $this->connection($filters);

        // Każda lista jest zawężana filtrami (data, stan, godzina), z pominięciem własnego filtra
        $options = function (string $column, array $ignore) use ($pdo, $from, $filters): array {
            [$filter, $params] = $this->filters(array_diff_key($filters, array_flip($ignore)));
            $statement = $pdo->prepare(
                "SELECT DISTINCT $column AS value $from WHERE " . self::COMPLETE_JOB . " AND $column IS NOT NULL" . $filter . ' ORDER BY value'
            );
            $statement->execute($params);

            return array_map('strval', $statement->fetchAll(PDO::FETCH_COLUMN));
        };

        return [
            'states' => $options(self::GROUPS['state'], ['state']),
            'policies' => $options(self::GROUPS['policy'], ['policy', 'version']),
            'versions' => $options(self::GROUPS['version'], ['version']),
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
     * @param array{environment?: ?string, from?: ?string, to?: ?string, policy?: ?string, version?: ?string, state?: ?string, hour?: ?string} $filters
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
        if (isset($filters['hour']) && $filters['hour'] !== '') {
            $sql .= ' AND DATEPART(HOUR, jcr.cn_job_date_start) = :hour';
            $params['hour'] = (int) $filters['hour'];
        }
        // '(brak)' to etykieta pustych wartości w kartach zliczeń
        foreach (['state' => 'state', 'policy' => 'policy', 'version' => 'version'] as $key => $group) {
            if (empty($filters[$key])) {
                continue;
            }
            $column = self::GROUPS[$group];
            if ($filters[$key] === '(brak)') {
                $sql .= " AND $column IS NULL";
            } else {
                $sql .= " AND $column = :$key";
                $params[$key] = $filters[$key];
            }
        }

        return [$sql, $params];
    }

    private function environmentUrl(string $environment): ?string
    {
        return match ($environment) {
            'testing' => $this->testingUrl,
            'staging' => $this->stagingUrl,
            'production' => $this->productionUrl,
            default => null,
        };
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

        $url = $this->environmentUrl($environment);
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
