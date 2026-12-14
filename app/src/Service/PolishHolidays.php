<?php

declare(strict_types=1);

namespace App\Service;

/**
 * Polskie dni ustawowo wolne od pracy wyliczane lokalnie (bez zewnętrznego API).
 */
class PolishHolidays
{
    /**
     * @return array<string, string> mapa: Y-m-d => nazwa święta
     */
    public function forYear(int $year): array
    {
        $holidays = [
            "$year-01-01" => 'Nowy Rok',
            "$year-01-06" => 'Trzech Króli',
            "$year-05-01" => 'Święto Pracy',
            "$year-05-03" => 'Święto Konstytucji 3 Maja',
            "$year-08-15" => 'Wniebowzięcie NMP',
            "$year-11-01" => 'Wszystkich Świętych',
            "$year-11-11" => 'Święto Niepodległości',
            "$year-12-25" => 'Boże Narodzenie',
            "$year-12-26" => 'Drugi dzień Bożego Narodzenia',
        ];
        if ($year >= 2025) {
            $holidays["$year-12-24"] = 'Wigilia Bożego Narodzenia';
        }

        $easter = $this->easter($year);
        $holidays[$easter->format('Y-m-d')] = 'Wielkanoc';
        $holidays[$easter->modify('+1 day')->format('Y-m-d')] = 'Poniedziałek Wielkanocny';
        $holidays[$easter->modify('+49 days')->format('Y-m-d')] = 'Zielone Świątki';
        $holidays[$easter->modify('+60 days')->format('Y-m-d')] = 'Boże Ciało';

        ksort($holidays);

        return $holidays;
    }

    /**
     * @return array<string, string>
     */
    public function between(\DateTimeInterface $from, \DateTimeInterface $to): array
    {
        $result = [];
        for ($year = (int) $from->format('Y'); $year <= (int) $to->format('Y'); ++$year) {
            $result += $this->forYear($year);
        }

        $min = $from->format('Y-m-d');
        $max = $to->format('Y-m-d');

        return array_filter(
            $result,
            static fn (string $name, string $date): bool => $date >= $min && $date <= $max,
            ARRAY_FILTER_USE_BOTH
        );
    }

    public function getName(\DateTimeInterface $date): ?string
    {
        return $this->forYear((int) $date->format('Y'))[$date->format('Y-m-d')] ?? null;
    }

    private function easter(int $year): \DateTimeImmutable
    {
        $a = $year % 19;
        $b = intdiv($year, 100);
        $c = $year % 100;
        $d = intdiv($b, 4);
        $e = $b % 4;
        $f = intdiv($b + 8, 25);
        $g = intdiv($b - $f + 1, 3);
        $h = (19 * $a + $b - $d - $g + 15) % 30;
        $i = intdiv($c, 4);
        $k = $c % 4;
        $l = (32 + 2 * $e + 2 * $i - $h - $k) % 7;
        $m = intdiv($a + 11 * $h + 22 * $l, 451);
        $month = intdiv($h + $l - 7 * $m + 114, 31);
        $day = ($h + $l - 7 * $m + 114) % 31 + 1;

        return new \DateTimeImmutable(sprintf('%04d-%02d-%02d', $year, $month, $day));
    }
}
