-- Safe to run again if the custom fields column already exists.
SET @has_custom_profile_fields = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'profiles'
    AND COLUMN_NAME = 'custom_fields'
);
SET @custom_profile_fields_migration_sql = IF(
  @has_custom_profile_fields = 0,
  'ALTER TABLE profiles ADD COLUMN custom_fields JSON NULL',
  'SELECT 1'
);
PREPARE custom_profile_fields_migration_stmt FROM @custom_profile_fields_migration_sql;
EXECUTE custom_profile_fields_migration_stmt;
DEALLOCATE PREPARE custom_profile_fields_migration_stmt;
