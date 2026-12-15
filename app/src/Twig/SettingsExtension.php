<?php

declare(strict_types=1);

namespace App\Twig;

use App\Enum\Theme;
use App\Service\AppSettingsService;
use App\Settings\SettingsMenu;
use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;

class SettingsExtension extends AbstractExtension
{
    public function __construct(
        private readonly SettingsMenu $menu,
        private readonly AppSettingsService $settings,
    ) {}

    public function getFunctions(): array
    {
        return [
            new TwigFunction('settings_menu', fn (): array => $this->menu->sections()),
            new TwigFunction('app_theme', fn (): Theme => $this->settings->getTheme()),
        ];
    }
}
