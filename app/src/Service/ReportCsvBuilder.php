<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Event;
use App\Helper\AdfHelper;

class ReportCsvBuilder
{
    private const HEADERS = ['Klucz zgłoszenia', 'Projekt', 'Podsumowanie zgłoszenia', 'Data', 'Czas w minutach', 'Komentarz'];

    /**
     * Buduje treść CSV (UTF-8 z BOM, separator ";") z wydarzeń kalendarza.
     *
     * @param list<Event> $events
     */
    public function build(array $events): string
    {
        usort($events, static fn (Event $a, Event $b): int => ($a->getOption('worklog')['started'] ?? '') <=> ($b->getOption('worklog')['started'] ?? ''));

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, self::HEADERS, ';');

        $totalSeconds = 0;
        foreach ($events as $event) {
            $worklog = $event->getOption('worklog');
            $issue = $event->getOption('issue');
            $totalSeconds += (int) $worklog['timeSpentSeconds'];

            fputcsv($handle, [
                $issue['key'],
                strstr($issue['key'], '-', true),
                $issue['fields']['summary'],
                (new \DateTime($worklog['started']))->format('Y-m-d'),
                (int) round($worklog['timeSpentSeconds'] / 60),
                AdfHelper::toText($worklog['comment'] ?? null),
            ], ';');
        }

        $totalMinutes = (int) round($totalSeconds / 60);
        fputcsv($handle, [
            'PODSUMOWANIE',
            '',
            'Suma czasu pracy:',
            '',
            $totalMinutes,
            sprintf('%d godz. %d min.', intdiv($totalMinutes, 60), $totalMinutes % 60),
        ], ';');

        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return "\xEF\xBB\xBF" . $csv;
    }
}
