FROM php:8.5-fpm-alpine

# Instalacja zależności systemowych i rozszerzeń PHP (wymaganych przez Symfony)
RUN apk update && apk add --no-cache \
    git \
    unzip \
    libzip-dev \
    libpq-dev \
    && docker-php-ext-install zip pdo_mysql pdo_pgsql

# Sterownik MSSQL: Microsoft ODBC Driver 18 + rozszerzenie pdo_sqlsrv
RUN set -eux; \
    case "$(uname -m)" in \
        x86_64) arch="amd64" ;; \
        aarch64|arm64) arch="arm64" ;; \
        *) echo "Nieobsługiwana architektura: $(uname -m)"; exit 1 ;; \
    esac; \
    apk add --no-cache --virtual .mssql-build-deps $PHPIZE_DEPS unixodbc-dev curl; \
    apk add --no-cache unixodbc libstdc++; \
    curl -fsSLO "https://download.microsoft.com/download/ade174b7-8cea-4543-91a6-c33ae320c2f0/msodbcsql18_18.7.1.1-1_${arch}.apk"; \
    apk add --no-cache --allow-untrusted "msodbcsql18_18.7.1.1-1_${arch}.apk"; \
    rm -f msodbcsql18_*.apk; \
    pecl install pdo_sqlsrv; \
    docker-php-ext-enable pdo_sqlsrv; \
    apk del .mssql-build-deps

# Instalacja Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer
ENV COMPOSER_ALLOW_SUPERUSER=1

WORKDIR /var/www/html

# Instalacja zależności w obrazie (wypełnia także cache Composera dla uruchomienia w kontenerze)
COPY ./app/composer.json ./app/composer.lock ./
RUN composer install --no-scripts --no-autoloader --prefer-dist --no-interaction

# Kopiowanie plików aplikacji i konfiguracji PHP
COPY ./app/ .
RUN composer dump-autoload --optimize --no-interaction
COPY docker/php/php.ini /usr/local/etc/php/

COPY docker/php/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 9000
ENTRYPOINT ["entrypoint.sh"]
CMD ["php-fpm"]