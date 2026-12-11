<?php

/**
 * @file
 * HRFlow site settings.
 *
 * Committed to Git: contains no secrets. Environment specific values are
 * read from environment variables or from settings.ddev.php /
 * settings.local.php, which are ignored by Git.
 */

$databases = [];

// Hash salt: injected from the environment in staging/production.
$settings['hash_salt'] = getenv('DRUPAL_HASH_SALT') ?: '';

$settings['update_free_access'] = FALSE;
$settings['container_yamls'][] = $app_root . '/' . $site_path . '/services.yml';
$settings['file_scan_ignore_directories'] = ['node_modules', 'bower_components'];
$settings['entity_update_batch_size'] = 50;
$settings['entity_update_backup'] = TRUE;
$settings['migrate_node_migrate_type_classic'] = FALSE;

// Configuration management.
$settings['config_sync_directory'] = '../config/sync';

// Private files live outside the web root. HR documents and uploads are
// never served through public URLs.
$settings['file_private_path'] = getenv('DRUPAL_PRIVATE_PATH') ?: '../private';

// Production database credentials come from environment variables, which
// ECS injects from AWS Secrets Manager.
if (getenv('DRUPAL_DB_HOST')) {
  $databases['default']['default'] = [
    'driver' => 'mysql',
    'database' => getenv('DRUPAL_DB_NAME'),
    'username' => getenv('DRUPAL_DB_USER'),
    'password' => getenv('DRUPAL_DB_PASSWORD'),
    'host' => getenv('DRUPAL_DB_HOST'),
    'port' => getenv('DRUPAL_DB_PORT') ?: 3306,
    'prefix' => '',
    'collation' => 'utf8mb4_general_ci',
  ];
  $settings['trusted_host_patterns'] = array_filter(explode(',', getenv('DRUPAL_TRUSTED_HOSTS') ?: ''));
  $settings['reverse_proxy'] = TRUE;
  $settings['reverse_proxy_addresses'] = array_filter(explode(',', getenv('DRUPAL_REVERSE_PROXY_ADDRESSES') ?: ''));
}

// Redis cache backend (ElastiCache in production) when the module and a
// host are available.
if (getenv('REDIS_HOST') && file_exists($app_root . '/modules/contrib/redis/redis.services.yml')) {
  $settings['redis.connection']['interface'] = 'PhpRedis';
  $settings['redis.connection']['host'] = getenv('REDIS_HOST');
  $settings['cache']['default'] = 'cache.backend.redis';
  $settings['container_yamls'][] = 'modules/contrib/redis/example.services.yml';
}

// Environment indicator used by hrflow_graphql (introspection, debug).
$settings['hrflow_environment'] = getenv('HRFLOW_ENV') ?: 'development';

// Automatically generated include for settings managed by ddev.
if (getenv('IS_DDEV_PROJECT') == 'true' && file_exists(__DIR__ . '/settings.ddev.php')) {
  include __DIR__ . '/settings.ddev.php';
}

if (file_exists($app_root . '/' . $site_path . '/settings.local.php')) {
  include $app_root . '/' . $site_path . '/settings.local.php';
}
