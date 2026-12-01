<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\JiraCommentsTemplate;
use App\Enum\JiraCommentsTemplateKey;
use App\Repository\JiraCommentsTemplateRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/comment-templates', name: 'app_comment_templates_')]
class JiraCommentsTemplateController extends AbstractController
{
    public function __construct(
        private readonly JiraCommentsTemplateRepository $repository,
        private readonly EntityManagerInterface $entityManager,
    ) {}

    #[Route('', name: 'index', methods: ['GET'])]
    public function index(): Response
    {
        return $this->render('comment_template/index.html.twig', [
            'templates' => $this->repository->findAllOrdered(),
        ]);
    }

    #[Route('/table', name: 'table', methods: ['GET'])]
    public function table(): Response
    {
        return $this->render('comment_template/table.html.twig', [
            'templates' => $this->repository->findAllOrdered(),
        ]);
    }

    #[Route('/form', name: 'form', methods: ['POST'])]
    public function form(Request $request): Response
    {
        $template = $this->repository->find($request->request->getInt('id'));
        $used = array_map(
            static fn (JiraCommentsTemplate $t): string => $t->getKey()->value,
            $this->repository->findAll()
        );
        $keys = array_values(array_filter(
            JiraCommentsTemplateKey::cases(),
            static fn (JiraCommentsTemplateKey $k): bool => $k === $template?->getKey() || !in_array($k->value, $used, true)
        ));

        if ($template === null && $keys === []) {
            return new JsonResponse(['error' => 'Wszystkie klucze mają już szablony.'], Response::HTTP_BAD_REQUEST);
        }

        return $this->render('comment_template/form.html.twig', [
            'template' => $template,
            'keys' => $keys,
        ]);
    }

    #[Route('/save', name: 'save', methods: ['POST'])]
    public function save(Request $request): JsonResponse
    {
        $message = trim($request->request->getString('message'));
        $key = JiraCommentsTemplateKey::tryFrom($request->request->getString('key'));
        $id = $request->request->getInt('id');

        if ($key === null || $message === '') {
            return new JsonResponse(['error' => 'Podaj poprawny klucz i treść opisu.'], Response::HTTP_BAD_REQUEST);
        }

        $template = $id > 0 ? $this->repository->find($id) : null;
        $existing = $this->repository->findOneBy(['key' => $key]);
        if ($existing !== null && $existing !== $template) {
            return new JsonResponse(['error' => sprintf('Szablon dla klucza "%s" już istnieje.', $key->value)], Response::HTTP_CONFLICT);
        }

        if ($template === null) {
            $template = new JiraCommentsTemplate($key, $message);
            $this->entityManager->persist($template);
        } else {
            $template->setKey($key)->setMessage($message);
        }
        $this->entityManager->flush();

        return new JsonResponse(['id' => $template->getId()]);
    }

    #[Route('/delete', name: 'delete', methods: ['POST'])]
    public function delete(Request $request): JsonResponse
    {
        $template = $this->repository->find($request->request->getInt('id'));
        if ($template !== null) {
            $this->entityManager->remove($template);
            $this->entityManager->flush();
        }

        return new JsonResponse(['status' => 'OK']);
    }
}
