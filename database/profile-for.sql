-- Adds the relationship between the account holder and the matrimony profile subject.
-- Safe to run again if the column was already added manually.
SET @has_profile_for = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'profiles'
    AND COLUMN_NAME = 'profile_for'
);
SET @profile_for_migration_sql = IF(
  @has_profile_for = 0,
  'ALTER TABLE profiles ADD COLUMN profile_for ENUM(''self'', ''son'', ''daughter'', ''brother'', ''sister'', ''relative'', ''friend'') NOT NULL DEFAULT ''self''',
  'SELECT 1'
);
PREPARE profile_for_migration_stmt FROM @profile_for_migration_sql;
EXECUTE profile_for_migration_stmt;
DEALLOCATE PREPARE profile_for_migration_stmt;
