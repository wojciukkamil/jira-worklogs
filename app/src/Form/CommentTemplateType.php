<?php

declare(strict_types=1);

namespace App\Form;

use App\Dto\CommentTemplateData;
use App\Enum\JiraCommentsTemplateKey;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\EnumType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

class CommentTemplateType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('key', EnumType::class, [
                'label' => 'Klucz:',
                'class' => JiraCommentsTemplateKey::class,
                'choices' => $options['available_keys'],
                'choice_label' => static fn (JiraCommentsTemplateKey $key): string => $key->value,
            ])
            ->add('message', TextareaType::class, [
                'label' => 'Opis pracy:',
                'attr' => ['rows' => 4],
            ]);
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => CommentTemplateData::class,
            'csrf_protection' => false,
            'attr' => ['data-ajax-form' => ''],
            'available_keys' => JiraCommentsTemplateKey::cases(),
        ]);
        $resolver->setAllowedTypes('available_keys', 'array');
    }
}
