-- ============================================================================
-- MIGRATION 007: Restaurant Admin/Staff first-time activation
-- Additive and safe to re-run. Does not touch Super Admin tables.
--   * Account status (pending activation / active / disabled)
--   * Temporary credential expiry, activation time, login lockout
--   * Email may be NULL only while an account is pending activation
--   * AdminSession purpose (normal session or short activation session)
-- ============================================================================

BEGIN;

DO $$ BEGIN
  CREATE TYPE admin_account_status_enum AS ENUM ('PENDING_ACTIVATION', 'ACTIVE', 'DISABLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "RestaurantAdmin"
    ADD COLUMN IF NOT EXISTS "Status" admin_account_status_enum NOT NULL DEFAULT 'PENDING_ACTIVATION',
    ADD COLUMN IF NOT EXISTS "TempCredentialsExpireAt" TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS "ActivatedAt" TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS "FailedLoginCount" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "LockedUntil" TIMESTAMPTZ;

-- Admins who already changed their first password are active. The others keep
-- today's meaning (first login not finished) and stay pending activation.
UPDATE "RestaurantAdmin" SET "Status" = 'ACTIVE'
 WHERE "MustChangePassword" = FALSE AND "Status" = 'PENDING_ACTIVATION';

ALTER TABLE "RestaurantAdmin" ALTER COLUMN "Email" DROP NOT NULL;
ALTER TABLE "RestaurantAdmin" DROP CONSTRAINT IF EXISTS "chk_admin_email_when_not_pending";
ALTER TABLE "RestaurantAdmin" ADD CONSTRAINT "chk_admin_email_when_not_pending"
    CHECK ("Status" = 'PENDING_ACTIVATION' OR "Email" IS NOT NULL);
ALTER TABLE "RestaurantAdmin" DROP CONSTRAINT IF EXISTS "chk_admin_has_login_identifier";
ALTER TABLE "RestaurantAdmin" ADD CONSTRAINT "chk_admin_has_login_identifier"
    CHECK ("Email" IS NOT NULL OR "Username" IS NOT NULL);

ALTER TABLE "AdminSession"
    ADD COLUMN IF NOT EXISTS "Purpose" VARCHAR(16) NOT NULL DEFAULT 'FULL';
ALTER TABLE "AdminSession" DROP CONSTRAINT IF EXISTS "chk_adminsession_purpose";
ALTER TABLE "AdminSession" ADD CONSTRAINT "chk_adminsession_purpose"
    CHECK ("Purpose" IN ('FULL', 'ACTIVATION'));
CREATE INDEX IF NOT EXISTS "AdminSession_ExpiresAt_idx" ON "AdminSession" ("ExpiresAt");

COMMIT;
