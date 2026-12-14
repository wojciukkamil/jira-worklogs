<?php

declare(strict_types=1);

namespace App\Dto;

use App\Validator\WorkingDay;
use Symfony\Component\Validator\Constraints as Assert;

class VacationData
{
    /** @var list<string> daty w formacie Y-m-d */
    #[Assert\Count(min: 1, minMessage: 'Wybierz co najmniej jeden dzień.', groups: ['add', 'delete'])]
    #[Assert\All([new WorkingDay(groups: ['add'])], groups: ['add'])]
    public array $dates = [];
}
