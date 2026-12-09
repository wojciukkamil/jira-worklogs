<?php

declare(strict_types=1);

namespace App\Form;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\ChoiceType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\Form\FormEvent;
use Symfony\Component\Form\FormEvents;

class WorklogAddType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->add('issueKey', ChoiceType::class, $this->issueKeyOptions(null));

        // Lista zadań jest ładowana przez AJAX (select2), więc dozwolona jest przesłana wartość.
        $builder->addEventListener(FormEvents::PRE_SUBMIT, function (FormEvent $event): void {
            $data = $event->getData();
            $key = is_array($data) && is_string($data['issueKey'] ?? null) && $data['issueKey'] !== '' ? $data['issueKey'] : null;
            $event->getForm()->add('issueKey', ChoiceType::class, $this->issueKeyOptions($key));
        });
    }

    public function getParent(): string
    {
        return WorklogType::class;
    }

    /**
     * @return array<string, mixed>
     */
    private function issueKeyOptions(?string $selected): array
    {
        return [
            'label' => 'Jira task:',
            'choices' => $selected !== null ? [$selected => $selected] : [],
            'placeholder' => 'Wyszukaj...',
            'attr' => ['class' => 'js-issue-select'],
        ];
    }
}
