<?php

declare(strict_types=1);

namespace App\Enum;

enum ThemeCategory: string
{
    case Application = 'application';
    case Color = 'color';
    case Season = 'season';
    case Holiday = 'holiday';

    public function label(): string
    {
        return match ($this) {
            self::Color => 'Kolory',
            self::Season => 'Pory roku',
            self::Holiday => 'Święta',
            self::Application => 'Aplikacje',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::Color => 'fas fa-palette',
            self::Season => 'fas fa-leaf',
            self::Holiday => 'fas fa-gift',
            self::Application => 'fas fa-layer-group',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Color => 'Klasyczne motywy oparte na wiodącym kolorze oraz tryb ciemny.',
            self::Season => 'Kompozycje dopasowane do klimatu poszczególnych pór roku.',
            self::Holiday => 'Okolicznościowe szablony ze świątecznymi detalami i akcentami.',
            self::Application => 'Motywy odwzorowujące 1:1 wygląd zewnętrznych aplikacji.',
        };
    }
}
