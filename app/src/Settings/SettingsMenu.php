<?php

declare(strict_types=1);

namespace App\Settings;

/**
 * Struktura menu modułu ustawień: sekcje (rodzaje ustawień) z pozycjami.
 */
final class SettingsMenu
{
    /**
     * @return list<array{id: string, label: string, icon: string, items: list<array{label: string, route: string}>}>
     */
    public function sections(): array
    {
        return [
            [
                'id' => 'dictionaries',
                'label' => 'Słowniki',
                'icon' => 'fas fa-book',
                'items' => [
                    ['label' => 'Szablony opisów', 'route' => 'app_settings_comment_templates_index'],
                ],
            ],
            [
                'id' => 'vacations',
                'label' => 'Urlopy',
                'icon' => 'fas fa-umbrella-beach',
                'route' => 'app_settings_vacations_index',
                'items' => [],
            ],
            [
                'id' => 'appearance',
                'label' => 'Wygląd',
                'icon' => 'fas fa-paint-brush',
                'items' => [
                    ['label' => 'Motywy', 'route' => 'app_settings_theme_index'],
                ],
            ],
        ];
    }
}
