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
use Symfony\Component\Routing\Attribute\Route;
use Throwable;

#[Route('/', name: 'app_')]
class AnaliseController
{
    public function __construct(
        private readonly JiraApiClient $jiraApiClient,
        private readonly AnaliseRepository $analiseRepository
    ) {}

    #[Route('/analise', name: 'analise', methods: ['GET'])]
    #[Template('analise/index.html.twig')]
    public function index(Request $request): array
    {
        return [];
    }

    #[Route('/analise/data', name: 'analise_data', methods: ['GET'])]
    public function data(Request $request): JsonResponse
    {
        return $this->respond(fn (string $source, array $filters) => $this->analiseRepository->fetchJobs($source, $filters), $request);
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

    private function respond(callable $fetch, Request $request): JsonResponse
    {
        $filters = [
            'environment' => $request->query->get('environment') ?: null,
            'from' => $request->query->get('from') ?: null,
            'to' => $request->query->get('to') ?: null,
            'policy' => $request->query->get('policy') ?: null,
            'version' => $request->query->get('version') ?: null,
        ];

        try {
            $rows = $fetch($request->query->getString('source', 'polisowanie'), $filters);
        } catch (InvalidArgumentException $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        } catch (Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_INTERNAL_SERVER_ERROR);
        }

        return new JsonResponse($rows);
    }
}
