<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Exception\JiraApiException;
use App\Service\JiraService;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Ładuje zalogowanego użytkownika Jiry do sesji, aby nagłówek mógł go wyświetlić.
 */
class JiraUserSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly JiraService $jira,
        private readonly LoggerInterface $logger,
    ) {}

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::REQUEST => ['onRequest', 5]];
    }

    public function onRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        if (!$event->isMainRequest() || $request->isXmlHttpRequest() || !$request->hasSession()) {
            return;
        }

        $path = $request->getPathInfo();
        if (str_starts_with($path, '/jira') || str_starts_with($path, '/_') || str_starts_with($path, '/worklogs/form')) {
            return;
        }

        try {
            $this->jira->loadCurrentUser();
        } catch (JiraApiException $e) {
            $this->logger->warning('Nie udało się pobrać użytkownika Jiry: ' . $e->getMessage());
        }
    }
}
