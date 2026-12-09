<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Event;
use App\Exception\JiraApiException;
use App\Helper\AdfHelper;
use App\Helper\JiraDateTimeHelper;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Jedyne miejsce komunikacji z API Jiry.
 */
class JiraService
{
    private const SESSION_USER_KEY = 'jiraAuthUser';
    private const EMBEDDED_WORKLOGS_LIMIT = 20;

    private readonly string $apiUrl;

    public function __construct(
        private readonly HttpClientInterface $httpClient,
        private readonly RequestStack $requestStack,
        #[Autowire('%app.jira_url%')]
        string $jiraUrl,
        #[Autowire('%app.jira_auth_email%')]
        private readonly string $authEmail,
        #[Autowire('%app.jira_auth_token%')]
        private readonly string $authToken,
    ) {
        $this->apiUrl = rtrim($jiraUrl, '/') . '/rest/api/3/';
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getCurrentUser(): ?array
    {
        return $this->requestStack->getSession()->get(self::SESSION_USER_KEY);
    }

    /**
     * Pobiera zalogowanego użytkownika Jiry i zapisuje go w sesji.
     *
     * @return array<string, mixed>
     */
    public function loadCurrentUser(): array
    {
        $user = $this->getCurrentUser();
        if (!empty($user)) {
            return $user;
        }

        $user = $this->request('GET', 'myself');
        if (!is_array($user) || $user === []) {
            throw new JiraApiException('Failed to retrieve Jira auth user data.');
        }
        $this->requestStack->getSession()->set(self::SESSION_USER_KEY, $user);

        return $user;
    }

    /**
     * @return list<Event>
     */
    public function getWorklogEvents(\DateTimeInterface $start, \DateTimeInterface $end): array
    {
        $user = $this->loadCurrentUser();
        $startDay = $start->format('Y-m-d');
        $endDay = $end->format('Y-m-d');

        $result = $this->request('GET', 'search/jql', [
            'query' => [
                'jql' => sprintf("worklogAuthor = currentUser() AND worklogDate >= '%s' AND worklogDate < '%s'", $startDay, $endDay),
                'fields' => 'summary,worklog',
                'maxResults' => 5000,
            ],
        ]);

        $events = [];
        foreach ($result['issues'] ?? [] as $issue) {
            if ($issue['fields']['worklog']['total'] >= self::EMBEDDED_WORKLOGS_LIMIT) {
                $all = $this->request('GET', sprintf('issue/%s/worklog', $issue['id']), ['query' => ['maxResults' => 5000]]);
                $issue['fields']['worklog']['worklogs'] = $all['worklogs'];
            }

            foreach ($issue['fields']['worklog']['worklogs'] as $worklog) {
                $startDate = new \DateTime($worklog['started']);
                $endDate = (new \DateTime($worklog['started']))->modify(sprintf('+%s seconds', $worklog['timeSpentSeconds']));

                if (
                    $worklog['author']['accountId'] === $user['accountId']
                    && $startDate->format('Y-m-d') >= $startDay
                    && $endDate->format('Y-m-d') < $endDay
                ) {
                    $events[] = new Event($issue['key'], $startDate, $endDate, [
                        'description' => $issue['fields']['summary'],
                        'icon' => $worklog['author']['avatarUrls']['16x16'],
                        'timeInterval' => JiraDateTimeHelper::intervalToString($startDate->diff($endDate)),
                        'worklog' => $worklog,
                        'issue' => $issue,
                    ]);
                }
            }
        }

        return $events;
    }

    /**
     * @return list<array{id: string, key: string, name: string}>
     */
    public function searchIssues(string $search): array
    {
        $result = $this->request('GET', 'search/jql', [
            'query' => [
                'jql' => sprintf('issuekey~"%1$s" OR summary~"%1$s"', addcslashes($search, '"\\')),
                'fields' => 'summary',
                'maxResults' => 20,
            ],
        ]);

        $issues = [];
        foreach ($result['issues'] ?? [] as $issue) {
            $issues[] = [
                'id' => $issue['id'],
                'key' => $issue['key'],
                'name' => sprintf('[%s] - %s', $issue['key'], $issue['fields']['summary']),
            ];
        }

        return $issues;
    }

    /**
     * @return array<string, mixed>
     */
    public function createWorklog(string $issueKey, \DateTimeInterface $started, string $timeSpent, string $message): array
    {
        return $this->request('POST', sprintf('issue/%s/worklog', $issueKey), [
            'json' => $this->worklogPayload($started, JiraDateTimeHelper::stringToSeconds($timeSpent), $message),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function updateWorklog(string $issueKey, string $worklogId, \DateTimeInterface $started, string $timeSpent, string $message): array
    {
        return $this->request('PUT', sprintf('issue/%s/worklog/%s', $issueKey, $worklogId), [
            'query' => ['adjustEstimate' => 'AUTO'],
            'json' => $this->worklogPayload($started, JiraDateTimeHelper::stringToSeconds($timeSpent), $message),
        ]);
    }

    /**
     * Zmienia termin czasu pracy (przeciągnięcie / zmiana rozmiaru w kalendarzu) zachowując opis.
     *
     * @return array<string, mixed>
     */
    public function moveWorklog(string $issueKey, string $worklogId, \DateTimeInterface $start, \DateTimeInterface $end): array
    {
        $current = $this->request('GET', sprintf('issue/%s/worklog/%s', $issueKey, $worklogId));
        $seconds = JiraDateTimeHelper::intervalToSeconds($start->diff($end));

        return $this->request('PUT', sprintf('issue/%s/worklog/%s', $issueKey, $worklogId), [
            'query' => ['adjustEstimate' => 'AUTO'],
            'json' => $this->worklogPayload($start, $seconds, AdfHelper::toText($current['comment'] ?? null, "\n")),
        ]);
    }

    public function deleteWorklog(string $issueKey, string $worklogId): void
    {
        $this->request('DELETE', sprintf('issue/%s/worklog/%s', $issueKey, $worklogId));
    }

    /**
     * @return array<string, mixed>
     */
    private function worklogPayload(\DateTimeInterface $started, int $seconds, string $message): array
    {
        return [
            'started' => $started->format('Y-m-d\TH:i:s') . '.000' . $started->format('O'),
            'timeSpentSeconds' => $seconds,
            'comment' => AdfHelper::fromText($message),
        ];
    }

    /**
     * @param array<string, mixed> $options
     *
     * @return array<string, mixed>
     */
    private function request(string $method, string $path, array $options = []): array
    {
        $options['auth_basic'] = [$this->authEmail, $this->authToken];
        $options['headers'] = ['Accept' => 'application/json'];
        $options['timeout'] = 30;

        try {
            $response = $this->httpClient->request($method, $this->apiUrl . $path, $options);
            $status = $response->getStatusCode();
            $content = $response->getContent(false);
        } catch (\Throwable $e) {
            throw new JiraApiException('Error: ' . $e->getMessage(), 0, $e);
        }

        $data = $content === '' ? [] : json_decode($content, true);
        $data = is_array($data) ? $data : [];

        if ($status >= 400) {
            $message = implode(' ', $data['errorMessages'] ?? []) ?: implode(' ', $data['errors'] ?? []) ?: sprintf('Jira zwróciła błąd HTTP %d.', $status);
            throw new JiraApiException($message, $status);
        }

        return $data;
    }
}
