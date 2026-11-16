<?php

declare(strict_types=1);

namespace App\Controller;

use App\Service\JiraApiClient;
use App\Service\AnaliseRepository;
use InvalidArgumentException;
use Symfony\Bridge\Twig\Attribute\Template;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

#[Route('/', name: 'app_')]
class AnaliseController
{
    private const EXPORT_PAGE = 500;
    private const EXPORT_MAX = 200000;

    public function __construct(
        private readonly JiraApiClient $jiraApiClient,
        private readonly AnaliseRepository $analiseRepository
    ) {}

    #[Route('/analise', name: 'analise', methods: ['GET'])]
    #[Template('analise/index.html.twig')]
    public function index(Request $request): array
    {
        $environments = $this->analiseRepository->availableEnvironments();
        if ($environments === []) {
            throw new NotFoundHttpException();
        }

        return ['environments' => $environments];
    }

    #[Route('/analise/data', name: 'analise_data', methods: ['GET'])]
    public function data(Request $request): JsonResponse
    {
        return $this->respond(fn (string $source, array $filters) => $this->analiseRepository->fetchJobs($source, $filters), $request);
    }

    #[Route('/analise/tariffs', name: 'analise_tariffs', methods: ['GET'])]
    public function tariffs(Request $request): JsonResponse
    {
        return $this->respond(
            fn (string $source, array $filters) => $this->analiseRepository->fetchTariffCounts($source, $filters),
            $request
        );
    }

    #[Route('/analise/counts/{dimension}', name: 'analise_counts', requirements: ['dimension' => 'state|policy|version'], methods: ['GET'])]
    public function counts(Request $request, string $dimension): JsonResponse
    {
        return $this->respond(
            fn (string $source, array $filters) => $this->analiseRepository->fetchGroupCounts($dimension, $source, $filters),
            $request
        );
    }

    #[Route('/analise/options', name: 'analise_options', methods: ['GET'])]
    public function options(Request $request): JsonResponse
    {
        return $this->respond(
            fn (string $source, array $filters) => $this->analiseRepository->fetchFilterOptions($source, $filters),
            $request
        );
    }

    #[Route('/analise/list', name: 'analise_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $columns = array_keys(AnaliseRepository::LIST_COLUMNS);
        $order = $request->query->all('order')[0] ?? [];
        $orderBy = $columns[(int) ($order['column'] ?? -1)] ?? 'start';
        $search = $request->query->all('search')['value'] ?? '';

        $response = $this->respond(
            fn (string $source, array $filters) => $this->analiseRepository->fetchList(
                $source,
                $filters,
                $request->query->getInt('start'),
                $request->query->getInt('length', 25),
                is_string($search) ? $search : '',
                $orderBy,
                (string) ($order['dir'] ?? 'asc')
            ),
            $request
        );
        if ($response->getStatusCode() !== Response::HTTP_OK) {
            return $response;
        }

        $result = json_decode((string) $response->getContent(), true);

        return new JsonResponse([
            'draw' => $request->query->getInt('draw'),
            'recordsTotal' => $result['total'],
            'recordsFiltered' => $result['filtered'],
            'data' => $result['rows'],
            'durationLow' => $result['durationLow'],
            'durationHigh' => $result['durationHigh'],
        ]);
    }

    /**
     * Eksport CSV listingu (te same filtry, wyszukiwanie i sortowanie co w tabeli, bez paginacji).
     */
    #[Route('/analise/export', name: 'analise_export', methods: ['GET'])]
    public function export(Request $request): Response
    {
        $columns = array_keys(AnaliseRepository::LIST_COLUMNS);
        $orderBy = $columns[$request->query->getInt('orderColumn', -1)] ?? 'start';
        $search = $request->query->getString('search');

        try {
            $filters = $this->filters($request);
            $source = $request->query->getString('source', 'polisowanie');
            $first = $this->analiseRepository->fetchList(
                $source, $filters, 0, self::EXPORT_PAGE, $search, $orderBy, $request->query->getString('orderDir', 'asc')
            );
        } catch (InvalidArgumentException $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        } catch (Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_INTERNAL_SERVER_ERROR);
        }

        $orderDir = $request->query->getString('orderDir', 'asc');
        $response = new StreamedResponse(function () use ($first, $filters, $source, $search, $orderBy, $orderDir): void {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['CONTRACT_ID', 'Wznowienie', 'Numer polisy', 'Taryfa', 'Wersja', 'Status', 'Start', 'Stop', 'Czas [s]'], ';');

            $total = min($first['filtered'], self::EXPORT_MAX);
            $page = $first;
            $durations = [];
            for ($start = 0; $start < $total; $start += self::EXPORT_PAGE) {
                if ($start > 0) {
                    $page = $this->analiseRepository->fetchList($source, $filters, $start, self::EXPORT_PAGE, $search, $orderBy, $orderDir);
                }
                foreach ($page['rows'] as $row) {
                    if ($row['duration'] !== null) {
                        $durations[] = (float) $row['duration'];
                    }
                    fputcsv($out, array_map(
                        static fn ($v) => is_float($v) ? number_format($v, 3, '.', '') : $v,
                        array_values($row)
                    ), ';');
                }
            }

            fwrite($out, "\r\n");
            foreach ($this->summary($durations, $first['filtered'], $total, $filters, $source, $search) as $line) {
                fputcsv($out, $line, ';');
            }
            fclose($out);
        });
        $response->headers->set('Content-Type', 'text/csv; charset=utf-8');
        $response->headers->set('Content-Disposition', 'attachment; filename="analiza.csv"');

        return $response;
    }

    /**
     * Podsumowanie na końcu CSV: użyte filtry i statystyki czasu trwania (w sekundach).
     *
     * @param list<float>          $durations
     * @param array<string, ?string> $filters
     *
     * @return list<list<string>>
     */
    private function summary(array $durations, int $filtered, int $exported, array $filters, string $source, string $search): array
    {
        $fmt = static fn (float $v): string => number_format($v, 3, '.', '');
        $lines = [
            ['PODSUMOWANIE'],
            ['Środowisko', (string) $filters['environment']],
            ['Źródło', $source],
            ['Zakres od', (string) $filters['from']],
            ['Zakres do', (string) $filters['to']],
            ['Taryfa', (string) $filters['policy']],
            ['Wersja', (string) $filters['version']],
            ['Status', (string) $filters['state']],
            ['Wyszukiwanie', $search],
            ['Liczba rekordów', (string) $exported . ($exported < $filtered ? " (z $filtered)" : '')],
        ];

        $count = count($durations);
        if ($count === 0) {
            return $lines;
        }

        sort($durations);
        $sum = array_sum($durations);
        $positive = array_filter($durations, static fn (float $v): bool => $v > 0);
        $mid = intdiv($count, 2);

        $lines[] = ['Min [s]', $fmt($durations[0])];
        $lines[] = ['Max [s]', $fmt($durations[$count - 1])];
        $lines[] = ['Średnia arytmetyczna [s]', $fmt($sum / $count)];
        $lines[] = ['Mediana [s]', $fmt($count % 2 ? $durations[$mid] : ($durations[$mid - 1] + $durations[$mid]) / 2)];
        $lines[] = ['Średnia ważona (waga = czas trwania) [s]', $fmt($sum > 0 ? array_sum(array_map(static fn (float $v): float => $v * $v, $durations)) / $sum : 0.0)];
        $lines[] = ['Średnia geometryczna [s]', $fmt($positive ? exp(array_sum(array_map('log', $positive)) / count($positive)) : 0.0)];
        $lines[] = ['Średnia harmoniczna [s]', $fmt($positive ? count($positive) / array_sum(array_map(static fn (float $v): float => 1 / $v, $positive)) : 0.0)];
        $lines[] = ['Średnia kwadratowa (RMS) [s]', $fmt(sqrt(array_sum(array_map(static fn (float $v): float => $v * $v, $durations)) / $count))];

        return $lines;
    }

    /**
     * @return array<string, ?string>
     */
    private function filters(Request $request): array
    {
        return [
            'environment' => $request->query->get('environment') ?: null,
            'from' => $request->query->get('from') ?: null,
            'to' => $request->query->get('to') ?: null,
            'policy' => $request->query->get('policy') ?: null,
            'version' => $request->query->get('version') ?: null,
            'state' => $request->query->get('state') ?: null,
            'hour' => $request->query->has('hour') && $request->query->get('hour') !== '' ? (string) $request->query->getInt('hour') : null,
        ];
    }

    private function respond(callable $fetch, Request $request): JsonResponse
    {
        try {
            $rows = $fetch($request->query->getString('source', 'polisowanie'), $this->filters($request));
        } catch (InvalidArgumentException $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        } catch (Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_INTERNAL_SERVER_ERROR);
        }

        return new JsonResponse($rows);
    }
}
