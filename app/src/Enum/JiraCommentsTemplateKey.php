<?php

declare(strict_types=1);

namespace App\Enum;

enum JiraCommentsTemplateKey: string
{
    case Daily = 'daily';
    case Planning = 'planning';
    case Demo = 'demo';
    case Retro = 'retro';
    case Ref = 'ref';
    case Dev = 'dev';
    case Cr = 'cr';
    case Analysis = 'analysis';
}
