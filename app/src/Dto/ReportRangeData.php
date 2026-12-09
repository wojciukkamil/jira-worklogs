<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

class ReportRangeData
{
    #[Assert\NotNull(message: 'Podaj datę początkową.')]
    public ?\DateTimeImmutable $startDate = null;

    #[Assert\NotNull(message: 'Podaj datę końcową.')]
    #[Assert\GreaterThan(propertyPath: 'startDate', message: 'Data końcowa musi być późniejsza niż początkowa.')]
    public ?\DateTimeImmutable $endDate = null;
}
