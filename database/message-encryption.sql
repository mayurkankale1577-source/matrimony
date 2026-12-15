-- Widen the message field for the encrypted envelope. Existing message values are preserved as-is.
ALTER TABLE messages
  MODIFY message TEXT NOT NULL;
