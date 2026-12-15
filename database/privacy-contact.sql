-- Run this once against the matrimony database before deploying the privacy/contact-request feature.
-- Safe to run again if the visibility column was already added manually.
SET @has_profile_visibility = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'profiles'
    AND COLUMN_NAME = 'visibility'
);
SET @privacy_migration_sql = IF(
  @has_profile_visibility = 0,
  'ALTER TABLE profiles ADD COLUMN visibility ENUM(''public'', ''private'') NOT NULL DEFAULT ''public''',
  'SELECT 1'
);
PREPARE privacy_migration_stmt FROM @privacy_migration_sql;
EXECUTE privacy_migration_stmt;
DEALLOCATE PREPARE privacy_migration_stmt;

CREATE TABLE IF NOT EXISTS contact_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sender_id BIGINT UNSIGNED NOT NULL,
  receiver_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'accepted', 'declined') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contact_request_pair (sender_id, receiver_id),
  KEY idx_contact_requests_receiver_status (receiver_id, status, created_at),
  KEY idx_contact_requests_sender (sender_id)
);

CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_id BIGINT UNSIGNED NOT NULL,
  blocked_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (blocker_id, blocked_id),
  KEY idx_user_blocks_blocked (blocked_id)
);
