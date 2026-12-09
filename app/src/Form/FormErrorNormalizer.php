<?php

declare(strict_types=1);

namespace App\Form;

use Symfony\Component\Form\FormInterface;

class FormErrorNormalizer
{
    /**
     * @return array<string, list<string>> komunikaty pogrupowane po nazwie pola ("_form" dla błędów ogólnych)
     */
    public function normalize(FormInterface $form): array
    {
        $errors = [];
        foreach ($form->getErrors(true) as $error) {
            $origin = $error->getOrigin();
            $name = $origin === null || $origin->isRoot() ? '_form' : $origin->getName();
            $errors[$name][] = $error->getMessage();
        }

        return $errors;
    }
}
