<?php

declare(strict_types=1);

namespace App\Controller\Settings;

use App\Dto\CommentTemplateData;
use App\Entity\JiraCommentsTemplate;
use App\Form\CommentTemplateType;
use App\Form\FormErrorNormalizer;
use App\Repository\JiraCommentsTemplateRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/settings/dictionaries/comment-templates', name: 'app_settings_comment_templates_')]
class CommentTemplateController extends AbstractController
{
    public function __construct(
        private readonly JiraCommentsTemplateRepository $repository,
        private readonly EntityManagerInterface $entityManager,
        private readonly FormErrorNormalizer $formErrors,
    ) {}

    #[Route('', name: 'index', methods: ['GET'])]
    public function index(): Response
    {
        return $this->render('settings/comment_template/index.html.twig');
    }

    #[Route('/data', name: 'data', methods: ['GET'])]
    public function data(Request $request): JsonResponse
    {
        $query = $request->query;
        $columns = ['key', 'message', 'createdAt', 'updatedAt', null];

        $filters = [];
        foreach ((array) $query->all('columns') as $i => $column) {
            $name = $columns[$i] ?? null;
            $value = is_array($column) ? (string) ($column['search']['value'] ?? '') : '';
            if (null !== $name && '' !== $value) {
                $filters[$name] = $value;
            }
        }

        $order = (array) (((array) $query->all('order'))[0] ?? []);
        $orderColumn = $columns[(int) ($order['column'] ?? 0)] ?? 'key';

        $result = $this->repository->findForDataTable(
            (string) (((array) $query->all('search'))['value'] ?? ''),
            $filters,
            $orderColumn ?? 'key',
            (string) ($order['dir'] ?? 'asc'),
            $query->getInt('start'),
            $query->getInt('length', 10),
        );

        $rows = array_map(fn (JiraCommentsTemplate $t): array => [
            'key' => $t->getKey()->value,
            'message' => $t->getMessage(),
            'createdAt' => $t->getCreatedAt()->format('Y-m-d H:i'),
            'updatedAt' => $t->getUpdatedAt()->format('Y-m-d H:i'),
            'editUrl' => $this->generateUrl('app_settings_comment_templates_edit', ['id' => $t->getId()]),
        ], $result['items']);

        return new JsonResponse([
            'draw' => $query->getInt('draw'),
            'recordsTotal' => $result['total'],
            'recordsFiltered' => $result['filtered'],
            'data' => $rows,
        ]);
    }

    #[Route('/{id}/edit', name: 'edit', requirements: ['id' => '\d+'], methods: ['GET', 'POST'])]
    public function edit(Request $request, int $id): Response
    {
        $template = $this->repository->find($id) ?? throw $this->createNotFoundException('Nie znaleziono szablonu.');

        $data = new CommentTemplateData();
        $data->key = $template->getKey();
        $data->message = $template->getMessage();

        $form = $this->createForm(CommentTemplateType::class, $data, [
            'action' => $this->generateUrl('app_settings_comment_templates_edit', ['id' => $id]),
            'available_keys' => $this->repository->findAvailableKeys($template),
        ]);

        if (!$request->isMethod('POST')) {
            return $this->render('settings/comment_template/_form.html.twig', ['form' => $form]);
        }

        $form->handleRequest($request);
        if (!$form->isSubmitted() || !$form->isValid()) {
            return new JsonResponse(['errors' => $this->formErrors->normalize($form)], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $existing = $this->repository->findOneBy(['key' => $data->key]);
        if ($existing !== null && $existing !== $template) {
            return new JsonResponse(
                ['errors' => ['key' => [sprintf('Szablon dla klucza "%s" już istnieje.', $data->key->value)]]],
                Response::HTTP_UNPROCESSABLE_ENTITY
            );
        }

        $template->setKey($data->key)->setMessage((string) $data->message);
        $this->entityManager->flush();

        return new JsonResponse(['status' => 'OK']);
    }
}
