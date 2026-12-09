<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Controller\ErrorController;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Przekierowuje nieobsłużone błędy aplikacji na stronę błędu.
 */
class ExceptionSubscriber implements EventSubscriberInterface
{
    public function __construct(private readonly UrlGeneratorInterface $urlGenerator) {}

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::EXCEPTION => ['onKernelException', -10]];
    }

    public function onKernelException(ExceptionEvent $event): void
    {
        $request = $event->getRequest();
        $path = $request->getPathInfo();

        // Żądania AJAX/JSON obsługują własne kontrolery; profiler i sama strona błędu pomijamy.
        if (!$event->isMainRequest()
            || $request->isXmlHttpRequest()
            || 'json' === $request->getPreferredFormat()
            || '/error' === $path
            || str_starts_with($path, '/_')
            || !$request->hasSession()
        ) {
            return;
        }

        $exception = $event->getThrowable();
        $status = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : 500;
        $message = 404 === $status
            ? 'Nie znaleziono żądanej strony.'
            : 'Wystąpił błąd: ' . ($exception->getMessage() ?: $exception::class);

        $request->getSession()->set(ErrorController::SESSION_KEY, ['status' => $status, 'message' => $message]);
        $event->setResponse(new RedirectResponse($this->urlGenerator->generate('app_error')));
    }
}
