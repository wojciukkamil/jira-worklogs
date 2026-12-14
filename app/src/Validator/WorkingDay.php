<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;

#[\Attribute(\Attribute::TARGET_PROPERTY | \Attribute::TARGET_METHOD)]
class WorkingDay extends Constraint
{
    public string $weekendMessage = 'Dzień {{ date }} jest weekendem - nie można dodać urlopu.';
    public string $holidayMessage = 'Dzień {{ date }} jest świętem ({{ name }}) - nie można dodać urlopu.';
    public string $invalidMessage = 'Niepoprawna data: {{ date }}.';
}
