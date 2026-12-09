<?php

declare(strict_types=1);

namespace App\Controller;

use App\Error\ErrorPage;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/', name: 'app_')]
class ErrorController
{
    public const SESSION_KEY = 'app_error';

    #[Route('/error', name: 'error', methods: ['GET'])]
    public function error(Request $request): Response
    {
        $error = $request->hasSession() ? $request->getSession()->remove(self::SESSION_KEY) : null;

        $status = (int) ($error['status'] ?? 500);
        $message = $error['message'] ?? 'Wystąpił nieoczekiwany błąd aplikacji.';

        return new Response(ErrorPage::render('Wystąpił błąd', $message, [], $status), $status);
    }
}
