<?php

declare(strict_types=1);

namespace App\Controller\Settings;

use App\Dto\VacationData;
use App\Dto\VacationEditData;
use App\Entity\Vacation;
use App\Form\FormErrorNormalizer;
use App\Form\VacationEditType;
use App\Form\VacationType;
use App\Repository\VacationRepository;
use App\Service\PolishHolidays;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/settings/dictionaries/vacations', name: 'app_settings_vacations_')]
class VacationController extends AbstractController
{
    public function __construct(
        private readonly VacationRepository $repository,
        private readonly EntityManagerInterface $entityManager,
        private readonly FormErrorNormalizer $formErrors,
        private readonly PolishHolidays $holidays,
    ) {}

    #[Route('', name: 'index', methods: ['GET'])]
    public function index(): Response
    {
        return $this->render('settings/vacation/index.html.twig');
    }

    /**
     * Urlopy i święta z podanego zakresu dat (używane przez kalendarz ustawień i kalendarz czasu pracy).
     */
    #[Route('/data', name: 'data', methods: ['GET'])]
    public function data(Request $request): JsonResponse
    {
        try {
            $from = new \DateTimeImmutable($request->query->getString('start'));
            $to = new \DateTimeImmutable($request->query->getString('end'));
        } catch (\Exception) {
            return new JsonResponse(['error' => 'Niepoprawny zakres dat.'], Response::HTTP_BAD_REQUEST);
        }

        $vacations = array_map(fn (Vacation $v): array => [
            'id' => $v->getId(),
            'date' => $v->getDate()->format('Y-m-d'),
            'editUrl' => $this->generateUrl('app_settings_vacations_edit', ['id' => $v->getId()]),
        ], $this->repository->findBetween($from, $to));

        return new JsonResponse([
            'vacations' => $vacations,
            'holidays' => (object) $this->holidays->between($from, $to),
        ]);
    }

    #[Route('/new', name: 'new', methods: ['GET', 'POST'])]
    public function new(Request $request): Response
    {
        $data = new VacationData();
        $data->dates = $this->datesFromQuery($request);

        $form = $this->createForm(VacationType::class, $data, [
            'mode' => 'add',
            'action' => $this->generateUrl('app_settings_vacations_new'),
        ]);

        if (!$request->isMethod('POST')) {
            return $this->render('settings/vacation/_form.html.twig', ['form' => $form]);
        }

        $form->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        $existing = $this->repository->findByDates($data->dates);
        foreach ($data->dates as $date) {
            if (!isset($existing[$date])) {
                $this->entityManager->persist(new Vacation(new \DateTimeImmutable($date)));
            }
        }
        $this->entityManager->flush();

        return new JsonResponse(['status' => 'OK']);
    }

    #[Route('/{id}/edit', name: 'edit', requirements: ['id' => '\d+'], methods: ['GET', 'POST'])]
    public function edit(Request $request, int $id): Response
    {
        $vacation = $this->repository->find($id) ?? throw $this->createNotFoundException('Nie znaleziono urlopu.');

        $data = new VacationEditData();
        $data->date = $vacation->getDate();

        $form = $this->createForm(VacationEditType::class, $data, [
            'action' => $this->generateUrl('app_settings_vacations_edit', ['id' => $id]),
        ]);

        if (!$request->isMethod('POST')) {
            return $this->render('settings/vacation/_form.html.twig', ['form' => $form]);
        }

        $form->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        $existing = $this->repository->findByDates([$data->date->format('Y-m-d')])[$data->date->format('Y-m-d')] ?? null;
        if (null !== $existing && $existing !== $vacation) {
            return new JsonResponse(
                ['errors' => ['date' => [sprintf('Urlop na dzień %s już istnieje.', $data->date->format('Y-m-d'))]]],
                Response::HTTP_UNPROCESSABLE_ENTITY
            );
        }

        $vacation->setDate($data->date);
        $this->entityManager->flush();

        return new JsonResponse(['status' => 'OK']);
    }

    #[Route('/delete', name: 'delete', methods: ['GET', 'POST'])]
    public function delete(Request $request): Response
    {
        $data = new VacationData();
        $data->dates = $this->datesFromQuery($request);

        $form = $this->createForm(VacationType::class, $data, [
            'mode' => 'delete',
            'action' => $this->generateUrl('app_settings_vacations_delete'),
        ]);

        if (!$request->isMethod('POST')) {
            return $this->render('settings/vacation/_form.html.twig', ['form' => $form, 'delete' => true]);
        }

        $form->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return $this->invalid($form);
        }

        foreach ($this->repository->findByDates($data->dates) as $vacation) {
            $this->entityManager->remove($vacation);
        }
        $this->entityManager->flush();

        return new JsonResponse(['status' => 'OK']);
    }

    /**
     * @return list<string>
     */
    private function datesFromQuery(Request $request): array
    {
        $raw = $request->query->getString('dates');

        return array_values(array_unique(array_filter(array_map('trim', explode(',', $raw)), static fn (string $d): bool => '' !== $d)));
    }

    private function invalid(FormInterface $form): JsonResponse
    {
        return new JsonResponse(['errors' => $this->formErrors->normalize($form)], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
