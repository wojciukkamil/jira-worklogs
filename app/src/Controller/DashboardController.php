<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Bridge\Twig\Attribute\Template;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Strona kalendarza czasu pracy. Dane i operacje na Jirze obsługuje JiraController.
 */
#[Route('/', name: 'app_dashboard_')]
class DashboardController
{
    #[Route('/', name: 'index', methods: ['GET'])]
    #[Template('dashboard/index.html.twig')]
    public function index(): array
    {
        return [];
    }
}
