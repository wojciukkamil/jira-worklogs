<?php

use App\Error\ErrorPage;
use App\Kernel;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;

require_once dirname(__DIR__).'/vendor/autoload_runtime.php';

return static function (array $context) {
    $missing = ErrorPage::missingEnv($context);

    if ($missing) {
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        if ('/error' !== $path) {
            return new RedirectResponse('/error');
        }

        return new Response(
            ErrorPage::render('Błąd konfiguracji aplikacji', 'Aplikacja nie może zostać uruchomiona, ponieważ brakuje wymaganej konfiguracji.', $missing, 503),
            503,
        );
    }

    return new Kernel($context['APP_ENV'], (bool) $context['APP_DEBUG']);
};
