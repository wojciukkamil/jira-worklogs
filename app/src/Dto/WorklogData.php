<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

class WorklogData
{
    public const TIME_SPENT_PATTERN = '/^(?=\S)(?:\d+\s*d)?\s*(?:\d+\s*h)?\s*(?:[0-5]?\d\s*m)?\s*(?:[0-5]?\d\s*s)?$/i';

    #[Assert\NotBlank(message: 'Musisz wybrać zadanie.')]
    #[Assert\Regex(pattern: '/^[A-Za-z][A-Za-z0-9_]*-\d+$/', message: 'Nieprawidłowy klucz zadania.')]
    public ?string $issueKey = null;

    #[Assert\Regex(pattern: '/^\d+$/', message: 'Nieprawidłowy identyfikator czasu pracy.')]
    public ?string $worklogId = null;

    #[Assert\NotNull(message: 'Podaj datę rozpoczęcia.')]
    public ?\DateTimeImmutable $start = null;

    #[Assert\NotBlank(message: 'Podaj czas pracy.')]
    #[Assert\Regex(pattern: self::TIME_SPENT_PATTERN, message: 'Nieprawidłowy format czasu pracy (np. 1h 30m). fdg')]
    public ?string $timeSpent = null;

    #[Assert\Length(max: 32000, maxMessage: 'Opis jest za długi.')]
    public ?string $message = null;
}
