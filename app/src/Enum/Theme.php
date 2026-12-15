<?php

declare(strict_types=1);

namespace App\Enum;

enum Theme: string
{
    case Default = 'default';
    case Dark = 'dark';
    case Green = 'green';
    case Purple = 'purple';
    case Red = 'red';
    case Christmas = 'christmas';

    public function label(): string
    {
        return match ($this) {
            self::Default => 'Domyślny (Niebieski)',
            self::Dark => 'Ciemny (Nocny)',
            self::Green => 'Zielony (Szmaragdowy)',
            self::Purple => 'Fioletowy (Ametyst)',
            self::Red => 'Czerwony (Karmazyn)',
            self::Christmas => 'Bożonarodzeniowy (Świąteczny)',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Default => 'Klasyczny, przejrzysty styl niebieski z wyraźnym kontrastem kalendarza.',
            self::Dark => 'Głęboki tryb ciemny chroniący wzrok z dopasowaną siatką i kartami kalendarza.',
            self::Green => 'Świeża paleta szmaragdowo-miętowa z wyrazistymi akcentami w kalendarzu.',
            self::Purple => 'Nowoczesny fioletowo-indygo motyw z eleganckim nagłówkiem i wydarzeniami.',
            self::Red => 'Wyrazisty motyw karmazynowy z dopasowanymi kolorami dni wolnych i wpisów.',
            self::Christmas => 'Świąteczny klimat z choinkową zielenią, czerwienią, złotymi akcentami i płatkami śniegu.',
        };
    }

    public function isDark(): bool
    {
        return $this === self::Dark;
    }

    public static function default(): self
    {
        return self::Default;
    }

    public static function fromStringOrDefault(?string $value): self
    {
        if (null === $value) {
            return self::Default;
        }

        return self::tryFrom($value) ?? self::Default;
    }
}
