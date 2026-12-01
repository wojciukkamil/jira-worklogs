<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\JiraCommentsTemplateKey;
use App\Repository\JiraCommentsTemplateRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: JiraCommentsTemplateRepository::class)]
#[ORM\Table(name: 'jira_comments_template')]
#[ORM\HasLifecycleCallbacks]
class JiraCommentsTemplate
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: Types::INTEGER)]
    private ?int $id = null;

    #[ORM\Column(name: '`key`', type: Types::STRING, length: 32, unique: true, enumType: JiraCommentsTemplateKey::class)]
    private JiraCommentsTemplateKey $key;

    #[ORM\Column(type: Types::TEXT)]
    private string $message;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    public function __construct(JiraCommentsTemplateKey $key, string $message)
    {
        $this->key = $key;
        $this->message = $message;
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = $this->createdAt;
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getKey(): JiraCommentsTemplateKey
    {
        return $this->key;
    }

    public function setKey(JiraCommentsTemplateKey $key): self
    {
        $this->key = $key;

        return $this;
    }

    public function getMessage(): string
    {
        return $this->message;
    }

    public function setMessage(string $message): self
    {
        $this->message = $message;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    #[ORM\PreUpdate]
    public function touch(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }
}
