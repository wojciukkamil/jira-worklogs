<?php

declare(strict_types=1);

namespace App\Error;

/**
 * Samodzielna strona błędu (Bootstrap) niezależna od kontenera Symfony,
 * dzięki czemu działa również przy brakującej konfiguracji.
 */
final class ErrorPage
{
    public const REQUIRED_ENV = [
        'JIRA_URL',
        'JIRA_AUTH_EMAIL',
        'JIRA_AUTH_TOKEN',
        'DATABASE_URL',
    ];

    /**
     * @param array<string, mixed> $context
     *
     * @return string[]
     */
    public static function missingEnv(array $context): array
    {
        return array_values(array_filter(
            self::REQUIRED_ENV,
            static fn (string $name): bool => !isset($context[$name]) || '' === trim((string) $context[$name]),
        ));
    }

    /**
     * @param string[] $missing
     */
    public static function render(string $title, string $message, array $missing = [], int $status = 500): string
    {
        $e = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $list = '';
        if ($missing) {
            $items = implode('', array_map(static fn (string $n): string => '<li><code>' . $e($n) . '</code></li>', $missing));
            $list = '<p class="mb-2">Brakujące zmienne konfiguracji (plik <code>.env.local</code> lub środowisko):</p>'
                . '<ul class="mb-0">' . $items . '</ul>';
        }

        $t = $e($title);
        $m = $e($message);

        return <<<HTML
<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{$t} – Jira Worklogs</title>
    <link rel="stylesheet" href="/assets/css/bootstrap.min.css">
</head>
<body class="bg-light">
<main class="container py-5">
    <div class="row justify-content-center">
        <div class="col-md-8 col-lg-6">
            <div class="card shadow-sm border-danger">
                <div class="card-header bg-danger text-white"><h1 class="h5 mb-0">{$t}</h1></div>
                <div class="card-body">
                    <div class="alert alert-danger" role="alert">
                        <p class="mb-2">{$m}</p>
                        {$list}
                    </div>
                    <a href="/" class="btn btn-primary">Wróć na stronę główną</a>
                </div>
                <div class="card-footer text-muted small">Kod błędu: {$status}</div>
            </div>
        </div>
    </div>
</main>
</body>
</html>
HTML;
    }
}
