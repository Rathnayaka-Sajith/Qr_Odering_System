-- Rollback for MIGRATION 009. Removes only the objects 009 created.
-- WARNING: deletes the PayHere attempt and notification history. Take a backup
-- first. Bill rows (and their PaymentStatus) are not touched.
BEGIN;
DROP TABLE IF EXISTS "PaymentNotification";
DROP TABLE IF EXISTS "PaymentAttempt";
DROP TYPE IF EXISTS payment_attempt_status_enum;
COMMIT;
