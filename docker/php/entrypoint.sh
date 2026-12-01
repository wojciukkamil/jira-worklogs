#!/bin/sh
set -e

# Inicjalizacja bazy: czekamy na Postgresa i uruchamiamy migracje (tworzą tabele i domyślne dane)
if [ -n "$DATABASE_URL" ] && [ -f bin/console ] && [ -f vendor/autoload.php ]; then
    echo "Oczekiwanie na bazę danych..."
    i=0
    until php bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration >/tmp/migrate.log 2>&1; do
        i=$((i + 1))
        if [ "$i" -ge 30 ]; then
            cat /tmp/migrate.log
            echo "Nie udało się zainicjować bazy danych." >&2
            break
        fi
        sleep 2
    done
    [ "$i" -lt 30 ] && cat /tmp/migrate.log
fi

exec "$@"
