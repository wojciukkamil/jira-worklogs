<?php

declare(strict_types=1);

namespace App\Form;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\HiddenType;
use Symfony\Component\Form\FormBuilderInterface;

class WorklogEditType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('issueKey', HiddenType::class)
            ->add('worklogId', HiddenType::class);
    }

    public function getParent(): string
    {
        return WorklogType::class;
    }
}
