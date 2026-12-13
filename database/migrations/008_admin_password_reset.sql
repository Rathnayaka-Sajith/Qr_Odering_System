-- ============================================================================
-- MIGRATION 008: Restaurant Admin/Staff password recovery
-- Additive and safe to re-run. Does not touch Super Admin tables or any
-- existing column. Requires migration 007.
--
-- One row per "send me a code" request. Nothing secret is stored in plain text:
--   * EmailHash / IpHash   keyed HMAC-SHA256, used only for rate limiting
--   * ChallengeHash        SHA-256 of the random token in the browser's cookie
--   * CodeHash             keyed HMAC-SHA256 of the 6-digit code
--   * ResetTokenHash       SHA-256 of the short-lived reset authorization token
-- AdminID is NULL for requests made for an email with no eligible account, so
-- those requests behave exactly like real ones and reveal nothing.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "AdminPasswordReset" (
    "ResetID"             VARCHAR(64) PRIMARY KEY,
    "AdminID"             VARCHAR(64) REFERENCES "RestaurantAdmin"("AdminID") ON DELETE CASCADE,
    "EmailHash"           VARCHAR(64) NOT NULL,
    "IpHash"              VARCHAR(64) NOT NULL,
    "ChallengeHash"       VARCHAR(64) NOT NULL,
    "CodeHash"            VARCHAR(64) NOT NULL,
    "CodeExpiresAt"       TIMESTAMPTZ NOT NULL,
    "FailedAttempts"      INTEGER NOT NULL DEFAULT 0,
    "VerifiedAt"          TIMESTAMPTZ,
    "ResetTokenHash"      VARCHAR(64),
    "ResetTokenExpiresAt" TIMESTAMPTZ,
    "InvalidatedAt"       TIMESTAMPTZ,
    "UsedAt"              TIMESTAMPTZ,
    "CreatedAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "chk_adminpasswordreset_attempts" CHECK ("FailedAttempts" >= 0),
    CONSTRAINT "chk_adminpasswordreset_token_pair"
        CHECK (("ResetTokenHash" IS NULL) = ("ResetTokenExpiresAt" IS NULL)),
    CONSTRAINT "chk_adminpasswordreset_token_after_verify"
        CHECK ("ResetTokenHash" IS NULL OR "VerifiedAt" IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS "AdminPasswordReset_ChallengeHash_key" ON "AdminPasswordReset" ("ChallengeHash");
CREATE UNIQUE INDEX IF NOT EXISTS "AdminPasswordReset_ResetTokenHash_key" ON "AdminPasswordReset" ("ResetTokenHash");
CREATE INDEX IF NOT EXISTS "AdminPasswordReset_AdminID_idx" ON "AdminPasswordReset" ("AdminID");
CREATE INDEX IF NOT EXISTS "AdminPasswordReset_EmailHash_CreatedAt_idx" ON "AdminPasswordReset" ("EmailHash", "CreatedAt");
CREATE INDEX IF NOT EXISTS "AdminPasswordReset_IpHash_CreatedAt_idx" ON "AdminPasswordReset" ("IpHash", "CreatedAt");
CREATE INDEX IF NOT EXISTS "AdminPasswordReset_CreatedAt_idx" ON "AdminPasswordReset" ("CreatedAt");

-- Only the server (Prisma, service connection) may read or write this table.
ALTER TABLE "AdminPasswordReset" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AdminPasswordReset" FROM anon, authenticated;

COMMIT;
