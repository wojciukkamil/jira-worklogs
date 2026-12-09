<?php

declare(strict_types=1);

namespace App\Form;

use App\Dto\WorklogData;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\DateTimeType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * Wspólne pola formularzy czasu pracy (dodawanie / edycja / podgląd).
 */
class WorklogType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('start', DateTimeType::class, [
                'label' => 'Data rozpoczęcia:',
                'widget' => 'single_text',
                'input' => 'datetime_immutable',
            ])
            ->add('timeSpent', TextType::class, [
                'label' => 'Czas pracy:',
            ])
            ->add('message', TextareaType::class, [
                'label' => 'Opis pracy:',
                'required' => false,
                'attr' => ['rows' => 4],
            ]);
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => WorklogData::class,
            'csrf_protection' => false,
            'attr' => ['data-ajax-form' => ''],
        ]);
    }
}
