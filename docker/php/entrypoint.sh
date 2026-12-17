#!/bin/sh
set -e

# Automatyczna instalacja zależności Composer (przy braku vendor lub zmianie composer.lock / APP_ENV)
if [ -f composer.json ]; then
    LOCK_FILE="composer.lock"
    [ -f "$LOCK_FILE" ] || LOCK_FILE="composer.json"
    LOCK_HASH="${APP_ENV:-dev}:$(sha256sum "$LOCK_FILE" | awk '{print $1}')"
    INSTALLED_HASH_FILE="vendor/.composer.lock.sha256"

    if [ ! -f vendor/autoload.php ] || [ ! -f "$INSTALLED_HASH_FILE" ] || [ "$(cat "$INSTALLED_HASH_FILE")" != "$LOCK_HASH" ]; then
        echo "Instalacja zależności Composer..."
        if [ "$APP_ENV" = "prod" ]; then
            composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
        else
            composer install --no-interaction --prefer-dist
        fi
        printf '%s' "$LOCK_HASH" > "$INSTALLED_HASH_FILE"
    fi
fi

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

# Zapewnienie uprawnień do zapisu dla php-fpm (www-data) w katalogu var
if [ -d var ]; then
    chmod -R a+rwX var 2>/dev/null || true
fi

exec "$@"

