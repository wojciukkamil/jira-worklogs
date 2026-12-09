<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\WorklogData;
use App\Enum\JiraCommentsTemplateKey;
use App\Form\WorklogAddType;
use App\Form\WorklogEditType;
use App\Helper\JiraDateTimeHelper;
use App\Repository\JiraCommentsTemplateRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Renderowanie formularzy czasu pracy (zawartość modali). Zapis odbywa się w JiraController.
 */
#[Route('/worklogs/form', name: 'app_worklog_form_')]
class WorklogFormController extends AbstractController
{
    public function __construct(private readonly JiraCommentsTemplateRepository $templates) {}

    #[Route('/add', name: 'add', methods: ['GET'])]
    public function add(Request $request): Response
    {
        $start = $this->parseDate($request->query->getString('start'));
        $end = $this->parseDate($request->query->getString('end'));

        $data = new WorklogData();
        $data->start = $start;
        $data->timeSpent = JiraDateTimeHelper::intervalToString($start->diff($end));

        $templates = $this->templates->findForSelect();
        $default = null;
        foreach ($templates as $template) {
            if ($template['key'] === JiraCommentsTemplateKey::Dev->value) {
                $default = $template;
            }
        }
        $data->message = $default['message'] ?? null;

        $form = $this->createForm(WorklogAddType::class, $data, [
            'action' => $this->generateUrl('app_jira_worklog_create'),
        ]);

        return $this->render('worklogs/add.html.twig', [
            'form' => $form,
            'commentTemplates' => $templates,
            'defaultTemplate' => $default,
        ]);
    }

    #[Route('/edit', name: 'edit', methods: ['GET'])]
    public function edit(Request $request): Response
    {
        $form = $this->createForm(WorklogEditType::class, $this->dataFromQuery($request), [
            'action' => $this->generateUrl('app_jira_worklog_update'),
        ]);

        return $this->render('worklogs/edit.html.twig', [
            'form' => $form,
            'summary' => $request->query->getString('summary'),
            'commentTemplates' => $this->templates->findForSelect(),
        ]);
    }

    #[Route('/show', name: 'show', methods: ['GET'])]
    public function show(Request $request): Response
    {
        $form = $this->createForm(WorklogEditType::class, $this->dataFromQuery($request), [
            'disabled' => true,
        ]);

        return $this->render('worklogs/show.html.twig', [
            'form' => $form,
            'summary' => $request->query->getString('summary'),
        ]);
    }

    private function dataFromQuery(Request $request): WorklogData
    {
        $start = $this->parseDate($request->query->getString('started'));
        $end = $start->modify(sprintf('+%d seconds', $request->query->getInt('timeSpentSeconds')));

        $data = new WorklogData();
        $data->issueKey = $request->query->getString('issueKey');
        $data->worklogId = $request->query->getString('worklogId');
        $data->start = $start;
        $data->timeSpent = JiraDateTimeHelper::intervalToString($start->diff($end));
        $data->message = $request->query->getString('message');

        return $data;
    }

    private function parseDate(string $value): \DateTimeImmutable
    {
        try {
            return (new \DateTimeImmutable($value))->setTimezone(new \DateTimeZone(date_default_timezone_get()));
        } catch (\Exception) {
            throw new BadRequestHttpException('Nieprawidłowa data.');
        }
    }
}
