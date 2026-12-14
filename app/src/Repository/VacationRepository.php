<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Vacation;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Vacation>
 */
class VacationRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Vacation::class);
    }

    /**
     * @return list<Vacation>
     */
    public function findBetween(\DateTimeInterface $from, \DateTimeInterface $to): array
    {
        return $this->createQueryBuilder('v')
            ->where('v.date BETWEEN :from AND :to')
            ->setParameter('from', $from->format('Y-m-d'))
            ->setParameter('to', $to->format('Y-m-d'))
            ->orderBy('v.date', 'ASC')
            ->getQuery()
            ->getResult();
    }

    /**
     * @param list<string> $dates daty w formacie Y-m-d
     *
     * @return array<string, Vacation> mapa: Y-m-d => urlop
     */
    public function findByDates(array $dates): array
    {
        if ([] === $dates) {
            return [];
        }

        $result = [];
        $items = $this->createQueryBuilder('v')
            ->where('v.date IN (:dates)')
            ->setParameter('dates', $dates)
            ->getQuery()
            ->getResult();
        foreach ($items as $item) {
            $result[$item->getDate()->format('Y-m-d')] = $item;
        }

        return $result;
    }
}
