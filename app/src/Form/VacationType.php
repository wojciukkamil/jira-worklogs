<?php

declare(strict_types=1);

namespace App\Form;

use App\Dto\VacationData;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\CallbackTransformer;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * Formularz dodawania (mode=add) i usuwania (mode=delete) urlopów dla wielu dat naraz.
 */
class VacationType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->add('dates', TextType::class, [
            'label' => 'delete' === $options['mode'] ? 'Urlopy do usunięcia:' : 'Dni urlopu:',
            'attr' => ['readonly' => true],
        ]);

        $builder->get('dates')->addModelTransformer(new CallbackTransformer(
            static fn (?array $dates): string => implode(', ', $dates ?? []),
            static fn (?string $value): array => array_values(array_unique(array_filter(
                array_map('trim', explode(',', (string) $value)),
                static fn (string $d): bool => '' !== $d
            ))),
        ));
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => VacationData::class,
            'csrf_protection' => false,
            'mode' => 'add',
            'attr' => ['data-ajax-form' => ''],
            'validation_groups' => static fn ($form): array => [$form->getConfig()->getOption('mode')],
        ]);
        $resolver->setAllowedValues('mode', ['add', 'delete']);
    }
}


