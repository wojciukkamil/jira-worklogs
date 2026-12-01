<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\JiraCommentsTemplate;
use App\Enum\JiraCommentsTemplateKey;
use App\Repository\JiraCommentsTemplateRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\RedirectResponse;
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
        $templates = $this->repository->findAllOrdered();
        $used = array_map(static fn (JiraCommentsTemplate $t): string => $t->getKey()->value, $templates);

        return $this->render('comment_template/index.html.twig', [
            'templates' => $templates,
            'freeKeys' => array_values(array_filter(
                JiraCommentsTemplateKey::cases(),
                static fn (JiraCommentsTemplateKey $k): bool => !in_array($k->value, $used, true)
            )),
        ]);
    }

    #[Route('/save', name: 'save', methods: ['POST'])]
    public function save(Request $request): RedirectResponse
    {
        $message = trim($request->request->getString('message'));
        $key = JiraCommentsTemplateKey::tryFrom($request->request->getString('key'));
        $id = $request->request->getInt('id');

        if ($key === null || $message === '') {
            $this->addFlash('error', 'Podaj poprawny klucz i treść opisu.');

            return $this->redirectToRoute('app_comment_templates_index');
        }

        $template = $id > 0 ? $this->repository->find($id) : null;
        $existing = $this->repository->findOneBy(['key' => $key]);
        if ($existing !== null && $existing !== $template) {
            $this->addFlash('error', sprintf('Szablon dla klucza "%s" już istnieje.', $key->value));

            return $this->redirectToRoute('app_comment_templates_index');
        }

        if ($template === null) {
            $template = new JiraCommentsTemplate($key, $message);
            $this->entityManager->persist($template);
        } else {
            $template->setKey($key)->setMessage($message);
        }
        $this->entityManager->flush();
        $this->addFlash('success', 'Zapisano szablon.');

        return $this->redirectToRoute('app_comment_templates_index');
    }

    #[Route('/{id}/delete', name: 'delete', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function delete(int $id): RedirectResponse
    {
        $template = $this->repository->find($id);
        if ($template !== null) {
            $this->entityManager->remove($template);
            $this->entityManager->flush();
            $this->addFlash('success', 'Usunięto szablon.');
        }

        return $this->redirectToRoute('app_comment_templates_index');
    }
}
