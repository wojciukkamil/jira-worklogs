<?php

declare(strict_types=1);

namespace App\Controller\Settings;

use Symfony\Bridge\Twig\Attribute\Template;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/settings', name: 'app_settings_')]
class SettingsController
{
    #[Route('', name: 'index', methods: ['GET'])]
    #[Template('settings/index.html.twig')]
    public function index(): array
    {
        return [];
    }
}
