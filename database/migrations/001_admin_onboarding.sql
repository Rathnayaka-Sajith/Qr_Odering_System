BEGIN;
ALTER TABLE "RestaurantAdmin"
    ADD COLUMN IF NOT EXISTS "Username" VARCHAR(64),
    ADD COLUMN IF NOT EXISTS "MustChangePassword" BOOLEAN NOT NULL DEFAULT TRUE;
CREATE UNIQUE INDEX IF NOT EXISTS "RestaurantAdmin_Username_key" ON "RestaurantAdmin" ("Username");

CREATE TABLE IF NOT EXISTS "AdminSession" (
    "TokenHash" VARCHAR(64) PRIMARY KEY,
    "AdminID" VARCHAR(64) NOT NULL REFERENCES "RestaurantAdmin"("AdminID") ON DELETE CASCADE,
    "ExpiresAt" TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS "AdminSession_AdminID_idx" ON "AdminSession" ("AdminID");
ALTER TABLE "AdminSession" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AdminSession" FROM anon, authenticated;
COMMIT;
