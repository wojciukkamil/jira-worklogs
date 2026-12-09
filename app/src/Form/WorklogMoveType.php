<?php

declare(strict_types=1);

namespace App\Form;

use App\Dto\WorklogMoveData;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\DateTimeType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

class WorklogMoveType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('start', DateTimeType::class, ['widget' => 'single_text', 'input' => 'datetime_immutable'])
            ->add('end', DateTimeType::class, ['widget' => 'single_text', 'input' => 'datetime_immutable']);
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults(['data_class' => WorklogMoveData::class, 'csrf_protection' => false]);
    }
}
