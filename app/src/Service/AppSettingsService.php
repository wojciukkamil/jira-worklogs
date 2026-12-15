<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\AppSetting;
use App\Enum\SettingKey;
use App\Enum\Theme;
use App\Repository\AppSettingRepository;
use Doctrine\DBAL\Exception as DbalException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Contracts\Service\ResetInterface;

class AppSettingsService implements ResetInterface
{
    /**
     * @var array<string, string|null>
     */
    private array $cache = [];

    public function __construct(
        private readonly AppSettingRepository $repository,
        private readonly EntityManagerInterface $entityManager,
    ) {}

    public function get(SettingKey $key, ?string $default = null): ?string
    {
        if (array_key_exists($key->value, $this->cache)) {
            return $this->cache[$key->value] ?? $default;
        }

        try {
            $value = $this->repository->findByKey($key)?->getValue();
        } catch (DbalException) {
            return $default;
        }

        $this->cache[$key->value] = $value;

        return $value ?? $default;
    }

    public function set(SettingKey $key, string $value): void
    {
        $setting = $this->repository->findByKey($key);
        if (null === $setting) {
            $setting = new AppSetting($key, $value);
            $this->entityManager->persist($setting);
        } else {
            $setting->setValue($value);
        }

        $this->entityManager->flush();
        $this->cache[$key->value] = $value;
    }

    public function getTheme(): Theme
    {
        return Theme::fromStringOrDefault($this->get(SettingKey::Theme));
    }

    public function setTheme(Theme $theme): void
    {
        $this->set(SettingKey::Theme, $theme->value);
    }

    public function reset(): void
    {
        $this->cache = [];
    }
}
