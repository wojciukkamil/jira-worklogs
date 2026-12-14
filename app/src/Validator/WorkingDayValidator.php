<?php

declare(strict_types=1);

namespace App\Validator;

use App\Service\PolishHolidays;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;

class WorkingDayValidator extends ConstraintValidator
{
    public function __construct(private readonly PolishHolidays $holidays) {}

    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof WorkingDay) {
            throw new UnexpectedTypeException($constraint, WorkingDay::class);
        }
        if (null === $value || '' === $value) {
            return;
        }

        if ($value instanceof \DateTimeInterface) {
            $date = $value;
        } else {
            $date = \DateTimeImmutable::createFromFormat('!Y-m-d', (string) $value);
            if (false === $date || $date->format('Y-m-d') !== $value) {
                $this->context->buildViolation($constraint->invalidMessage)->setParameter('{{ date }}', (string) $value)->addViolation();

                return;
            }
        }

        $label = $date->format('Y-m-d');
        if ((int) $date->format('N') >= 6) {
            $this->context->buildViolation($constraint->weekendMessage)->setParameter('{{ date }}', $label)->addViolation();

            return;
        }

        $holiday = $this->holidays->getName($date);
        if (null !== $holiday) {
            $this->context->buildViolation($constraint->holidayMessage)
                ->setParameter('{{ date }}', $label)
                ->setParameter('{{ name }}', $holiday)
                ->addViolation();
        }
    }
}
