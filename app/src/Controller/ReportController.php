<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\ReportRangeData;
use App\Form\ReportRangeType;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\Slugger\SluggerInterface;

/**
 * Formularz zakresu raportu i pobieranie wygenerowanych plików. Generowanie raportu: JiraController.
 */
#[Route('/report', name: 'app_report_')]
class ReportController extends AbstractController
{
    public function __construct(private readonly SluggerInterface $slugger) {}

    #[Route('/form', name: 'form', methods: ['GET'])]
    public function form(Request $request): Response
    {
        $data = new ReportRangeData();
        try {
            $data->startDate = new \DateTimeImmutable($request->query->getString('startDate', 'first day of this month'));
            $data->endDate = new \DateTimeImmutable($request->query->getString('endDate', 'first day of next month'));
        } catch (\Exception) {
            throw new BadRequestHttpException('Nieprawidłowy zakres dat.');
        }

        $form = $this->createForm(ReportRangeType::class, $data, [
            'action' => $this->generateUrl('app_jira_report'),
        ]);

        return $this->render('report/form.html.twig', ['form' => $form]);
    }

    #[Route('/download/{filename}', name: 'download', requirements: ['filename' => 'export_[0-9a-f.]+\.csv'], methods: ['GET'])]
    public function download(Request $request, string $filename): BinaryFileResponse
    {
        $filePath = sys_get_temp_dir() . '/' . $filename;
        if (!is_file($filePath)) {
            throw $this->createNotFoundException('Plik wygasł lub nie istnieje.');
        }

        $user = $request->getSession()->get('jiraAuthUser');
        $userName = $this->slugger->slug($user['displayName'] ?? 'uzytkownik', '_', 'pl');

        $response = new BinaryFileResponse($filePath);
        $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT, 'Raport_czasu_pracy_' . $userName . '.csv');
        $response->deleteFileAfterSend(true);

        return $response;
    }
}
