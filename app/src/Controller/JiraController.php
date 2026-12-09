<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\WorklogData;
use App\Dto\WorklogMoveData;
use App\Exception\CalendarExceptionInterface;
use App\Form\FormErrorNormalizer;
use App\Form\ReportRangeType;
use App\Form\WorklogAddType;
use App\Form\WorklogEditType;
use App\Form\WorklogMoveType;
use App\Dto\ReportRangeData;
use App\Exception\JiraApiException;
use App\Request\RequestParserInterface;
use App\Serializer\SerializerInterface;
use App\Service\JiraService;
use App\Service\ReportCsvBuilder;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Jedyny kontroler komunikujący się z Jirą (przez JiraService): kalendarz, czasy pracy, wyszukiwanie zadań, raport.
 */
#[Route('/jira', name: 'app_jira_')]
class JiraController extends AbstractController
{
    private const ISSUE_KEY = '[A-Za-z][A-Za-z0-9_]*-\d+';

    public function __construct(
        private readonly JiraService $jira,
        private readonly RequestParserInterface $requestParser,
        private readonly SerializerInterface $serializer,
        private readonly ReportCsvBuilder $reportCsvBuilder,
        private readonly FormErrorNormalizer $formErrors,
    ) {}

    #[Route('/events', name: 'events', methods: ['POST'])]
    public function events(Request $request): Response
    {
        try {
            $params = $this->requestParser->parse($request);
        } catch (CalendarExceptionInterface $e) {
            throw new BadRequestHttpException($e->getMessage(), $e);
        }

        return $this->callJira(function () use ($params): Response {
            $content = $this->serializer->serialize($this->jira->getWorklogEvents($params->start, $params->end));

            return JsonResponse::fromJsonString($content === '' ? '[]' : $content);
        });
    }

    #[Route('/issues', name: 'issues', methods: ['GET'])]
    public function issues(Request $request): Response
    {
        $search = trim($request->query->getString('search'));
        if ($search === '') {
            return new JsonResponse([]);
        }

        return $this->callJira(fn (): Response => new JsonResponse($this->jira->searchIssues($search)));
    }

    #[Route('/worklogs', name: 'worklog_create', methods: ['POST'])]
    public function createWorklog(Request $request): Response
    {
        $form = $this->createForm(WorklogAddType::class, new WorklogData())->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        /** @var WorklogData $data */
        $data = $form->getData();

        return $this->callJira(function () use ($data): Response {
            $this->jira->createWorklog($data->issueKey, $data->start, $data->timeSpent, $data->message ?? '');

            return new JsonResponse(['status' => 'OK']);
        });
    }

    #[Route('/worklogs/update', name: 'worklog_update', methods: ['POST'])]
    public function updateWorklog(Request $request): Response
    {
        $form = $this->createForm(WorklogEditType::class, new WorklogData())->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        /** @var WorklogData $data */
        $data = $form->getData();

        return $this->callJira(function () use ($data): Response {
            $this->jira->updateWorklog($data->issueKey, $data->worklogId, $data->start, $data->timeSpent, $data->message ?? '');

            return new JsonResponse(['status' => 'OK']);
        });
    }

    #[Route('/worklogs/{issueKey}/{worklogId}/move', name: 'worklog_move', requirements: ['issueKey' => self::ISSUE_KEY, 'worklogId' => '\d+'], methods: ['POST'])]
    public function moveWorklog(Request $request, string $issueKey, string $worklogId): Response
    {
        $form = $this->createForm(WorklogMoveType::class, new WorklogMoveData())->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        /** @var WorklogMoveData $data */
        $data = $form->getData();

        return $this->callJira(function () use ($issueKey, $worklogId, $data): Response {
            $this->jira->moveWorklog($issueKey, $worklogId, $data->start, $data->end);

            return new JsonResponse(['status' => 'OK']);
        });
    }

    #[Route('/worklogs/{issueKey}/{worklogId}', name: 'worklog_delete', requirements: ['issueKey' => self::ISSUE_KEY, 'worklogId' => '\d+'], methods: ['DELETE'])]
    public function deleteWorklog(string $issueKey, string $worklogId): Response
    {
        return $this->callJira(function () use ($issueKey, $worklogId): Response {
            $this->jira->deleteWorklog($issueKey, $worklogId);

            return new JsonResponse(['status' => 'OK']);
        });
    }

    #[Route('/report', name: 'report', methods: ['POST'])]
    public function report(Request $request): Response
    {
        $form = $this->createForm(ReportRangeType::class, new ReportRangeData())->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        /** @var ReportRangeData $data */
        $data = $form->getData();

        return $this->callJira(function () use ($data): Response {
            $csv = $this->reportCsvBuilder->build($this->jira->getWorklogEvents($data->startDate, $data->endDate));

            $fileName = 'export_' . uniqid() . '.csv';
            file_put_contents(sys_get_temp_dir() . '/' . $fileName, $csv);

            return new JsonResponse(['url' => $this->generateUrl('app_report_download', ['filename' => $fileName])]);
        });
    }

    private function invalid(FormInterface $form): JsonResponse
    {
        $errors = $form->isSubmitted() ? $this->formErrors->normalize($form) : ['_form' => ['Brak danych formularza.']];

        return new JsonResponse(['errors' => $errors], Response::HTTP_UNPROCESSABLE_ENTITY);
    }

    private function callJira(callable $call): Response
    {
        try {
            return $call();
        } catch (JiraApiException $e) {
            return new JsonResponse(['error' => $e->getMessage()], Response::HTTP_BAD_GATEWAY);
        }
    }
}
