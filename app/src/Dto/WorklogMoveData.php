<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

class WorklogMoveData
{
    #[Assert\NotNull(message: 'Podaj datę rozpoczęcia.')]
    public ?\DateTimeImmutable $start = null;

    #[Assert\NotNull(message: 'Podaj datę zakończenia.')]
    #[Assert\GreaterThan(propertyPath: 'start', message: 'Zakończenie musi być późniejsze niż rozpoczęcie.')]
    public ?\DateTimeImmutable $end = null;
}
