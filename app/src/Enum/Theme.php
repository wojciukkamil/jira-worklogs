<?php

declare(strict_types=1);

namespace App\Enum;

enum Theme: string
{
    case Jira = 'jira';
    case Redmine = 'redmine';
    case Default = 'default';
    case Dark = 'dark';
    case Green = 'green';
    case Purple = 'purple';
    case Red = 'red';
    case Spring = 'spring';
    case Summer = 'summer';
    case Autumn = 'autumn';
    case Winter = 'winter';
    case Christmas = 'christmas';
    case Easter = 'easter';

    public function label(): string
    {
        return match ($this) {
            self::Jira => 'Jira Cloud (Domyślny)',
            self::Redmine => 'Redmine (Klasyczny)',
            self::Default => 'Niebieski (Klasyczny)',
            self::Dark => 'Ciemny (Nocny)',
            self::Green => 'Zielony (Szmaragdowy)',
            self::Purple => 'Fioletowy (Ametyst)',
            self::Red => 'Czerwony (Karmazyn)',
            self::Spring => 'Wiosenny',
            self::Summer => 'Letni',
            self::Autumn => 'Jesienny',
            self::Winter => 'Zimowy',
            self::Christmas => 'Bożonarodzeniowy',
            self::Easter => 'Wielkanocny',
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
            self::Spring => 'Lekka wiosenna zieleń łąki połączona z kwiatem wiśni i świeżymi akcentami.',
            self::Summer => 'Słoneczna paleta błękitu nieba, turkusu i ciepłego letniego złota.',
            self::Autumn => 'Ciepłe barwy złotej jesieni — klonowy pomarańcz, cynamon i bursztyn.',
            self::Winter => 'Mroźny błękit lodowca, chłodne odcienie szronu i delikatne płatki śniegu.',
            self::Christmas => 'Świąteczny klimat z choinkową zielenią, czerwienią, złotymi akcentami i śniegiem.',
            self::Easter => 'Radosne pastelowe barwy pisanki — liliowy fiolet, żonkilowa żółć i wiosenna zieleń.',
            self::Jira => 'Odwzorowanie interfejsu Jira Cloud (Atlassian Design System).',
            self::Redmine => 'Odwzorowanie klasycznego interfejsu Redmine.',
        };
    }

    public function category(): ThemeCategory
    {
        return match ($this) {
            self::Default, self::Dark, self::Green, self::Purple, self::Red => ThemeCategory::Color,
            self::Spring, self::Summer, self::Autumn, self::Winter => ThemeCategory::Season,
            self::Christmas, self::Easter => ThemeCategory::Holiday,
            self::Jira, self::Redmine => ThemeCategory::Application,
        };
    }

    public function isDark(): bool
    {
        return $this === self::Dark;
    }

    public static function default(): self
    {
        return self::Jira;
    }

    public static function fromStringOrDefault(?string $value): self
    {
        if (null === $value) {
            return self::default();
        }

        return self::tryFrom($value) ?? self::default();
    }

    /**
     * @return list<array{category: ThemeCategory, themes: list<self>}>
     */
    public static function groupedByCategory(): array
    {
        $groups = [];
        foreach (ThemeCategory::cases() as $category) {
            $themes = array_values(array_filter(
                self::cases(),
                static fn (self $theme): bool => $theme->category() === $category
            ));
            if ([] !== $themes) {
                $groups[] = [
                    'category' => $category,
                    'themes' => $themes,
                ];
            }
        }

        return $groups;
    }
}
