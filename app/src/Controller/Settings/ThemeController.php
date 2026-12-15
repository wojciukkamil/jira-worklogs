<?php

declare(strict_types=1);

namespace App\Controller\Settings;

use App\Enum\Theme;
use App\Service\AppSettingsService;
use Symfony\Bridge\Twig\Attribute\Template;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/settings/theme', name: 'app_settings_theme_')]
class ThemeController extends AbstractController
{
    public function __construct(
        private readonly AppSettingsService $settings,
    ) {}

    #[Route('', name: 'index', methods: ['GET', 'POST'])]
    #[Template('settings/theme/index.html.twig')]
    public function index(Request $request): array|Response
    {
        if ($request->isMethod('POST')) {
            if (!$this->isCsrfTokenValid('settings_theme', $request->request->getString('_token'))) {
                $this->addFlash('danger', 'Nieprawidłowy token formularza. Spróbuj ponownie.');

                return $this->redirectToRoute('app_settings_theme_index');
            }

            $newTheme = Theme::tryFrom($request->request->getString('theme'));
            if (null === $newTheme) {
                $this->addFlash('danger', 'Wybrano nieprawidłowy motyw widoku.');

                return $this->redirectToRoute('app_settings_theme_index');
            }

            $this->settings->setTheme($newTheme);
            $this->addFlash('success', sprintf('Motyw widoku został zmieniony na: %s.', $newTheme->label()));

            return $this->redirectToRoute('app_settings_theme_index');
        }

        return [
            'themeGroups' => Theme::groupedByCategory(),
            'currentTheme' => $this->settings->getTheme(),
        ];
    }
}
