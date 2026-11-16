<?php

declare(strict_types=1);

namespace App\Twig;

use App\Service\AnaliseRepository;
use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;

class AnaliseExtension extends AbstractExtension
{
    public function __construct(private readonly AnaliseRepository $analiseRepository) {}

    public function getFunctions(): array
    {
        return [
            new TwigFunction('analise_enabled', fn (): bool => $this->analiseRepository->availableEnvironments() !== []),
        ];
    }
}
