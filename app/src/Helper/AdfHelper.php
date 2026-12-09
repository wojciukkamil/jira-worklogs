<?php

declare(strict_types=1);

namespace App\Helper;

final readonly class AdfHelper
{
    /**
     * Buduje dokument ADF (Atlassian Document Format) z zwykłego tekstu.
     *
     * @return array<string, mixed>
     */
    public static function fromText(string $text): array
    {
        $paragraph = ['type' => 'paragraph', 'content' => []];
        if ($text !== '') {
            $paragraph['content'][] = ['type' => 'text', 'text' => $text];
        }

        return ['type' => 'doc', 'version' => 1, 'content' => [$paragraph]];
    }

    /**
     * Wyciąga zwykły tekst z dokumentu ADF (lub zwraca tekst, jeśli podano string).
     */
    public static function toText(mixed $comment, string $separator = ' '): string
    {
        if (is_string($comment)) {
            return $comment;
        }
        if (!is_array($comment)) {
            return '';
        }

        $texts = [];
        $walker = static function (array $node) use (&$walker, &$texts): void {
            if (isset($node['text']) && is_string($node['text'])) {
                $texts[] = $node['text'];
            }
            foreach ($node['content'] ?? [] as $child) {
                if (is_array($child)) {
                    $walker($child);
                }
            }
        };
        $walker($comment);

        return implode($separator, $texts);
    }
}
