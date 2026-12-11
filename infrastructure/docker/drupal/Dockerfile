# syntax=docker/dockerfile:1.7
# Production image for the HRFlow Drupal backend (ECS Fargate).
# Build from the repository root:
#   docker build -f infrastructure/docker/drupal/Dockerfile \
#     --build-context config=infrastructure/docker/drupal -t hrflow-drupal backend

ARG PHP_VERSION=8.3

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --no-scripts --no-autoloader --ignore-platform-reqs
COPY . .
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --ignore-platform-reqs \
 && rm -rf web/sites/default/files \
 # Test code and fixtures are not needed at runtime.
 && find web/core vendor -type d \( -name tests -o -name Tests \) -prune -exec rm -rf {} +

FROM php:${PHP_VERSION}-apache-bookworm AS runtime

# PHP extensions required by Drupal (+ redis for ElastiCache).
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && apt-get install -y --no-install-recommends libpng-dev libjpeg62-turbo-dev libfreetype6-dev libzip-dev libicu-dev \
    libpng16-16 libjpeg62-turbo libfreetype6 libzip4 libicu72 default-mysql-client \
 && docker-php-ext-configure gd --with-freetype --with-jpeg \
 && docker-php-ext-install -j"$(nproc)" gd opcache pdo_mysql zip intl \
 && pecl install redis \
 && docker-php-ext-enable redis \
 && apt-get purge -y --auto-remove libpng-dev libjpeg62-turbo-dev libfreetype6-dev libzip-dev libicu-dev linux-libc-dev \
 && rm -rf /var/lib/apt/lists/* /tmp/pear

COPY --from=config php.ini /usr/local/etc/php/conf.d/zz-hrflow.ini
COPY --from=config apache.conf /etc/apache2/sites-available/000-default.conf
RUN a2enmod rewrite headers remoteip \
 && sed -ri 's/^ServerTokens .*/ServerTokens Prod/; s/^ServerSignature .*/ServerSignature Off/' /etc/apache2/conf-available/security.conf

WORKDIR /var/www/html
COPY --from=vendor --chown=www-data:www-data /app /var/www/html
RUN mkdir -p web/sites/default/files /var/www/private \
 && chown -R www-data:www-data web/sites/default/files /var/www/private

ENV HRFLOW_ENV=production \
    DRUPAL_PRIVATE_PATH=/var/www/private \
    PATH="/var/www/html/vendor/bin:${PATH}"

USER www-data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD php -r 'exit(@file_get_contents("http://127.0.0.1:8080/api/health") === false ? 1 : 0);'
CMD ["apache2-foreground"]
