<?php

declare(strict_types=1);

namespace App\Dto;

use App\Enum\JiraCommentsTemplateKey;
use Symfony\Component\Validator\Constraints as Assert;

class CommentTemplateData
{
    #[Assert\NotNull(message: 'Wybierz klucz.')]
    public ?JiraCommentsTemplateKey $key = null;

    #[Assert\NotBlank(message: 'Podaj treść opisu.')]
    #[Assert\Length(max: 65000, maxMessage: 'Opis jest za długi.')]
    public ?string $message = null;
}
