<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\AppSetting;
use App\Enum\SettingKey;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<AppSetting>
 */
class AppSettingRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, AppSetting::class);
    }

    public function findByKey(SettingKey $key): ?AppSetting
    {
        return $this->findOneBy(['key' => $key]);
    }
}
