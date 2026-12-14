<?php

declare(strict_types=1);

namespace App\Dto;

use App\Validator\WorkingDay;
use Symfony\Component\Validator\Constraints as Assert;

class VacationEditData
{
    #[Assert\NotNull(message: 'Podaj datę urlopu.')]
    #[WorkingDay]
    public ?\DateTimeImmutable $date = null;
}
