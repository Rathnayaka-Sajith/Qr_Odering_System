-- ============================================================================
-- MIGRATION 001: Supabase OrderSession.aiMemory (JSONB) & AIMessage Table
-- Safe, idempotent migration — run once in Supabase SQL Editor.
-- ============================================================================

BEGIN;

ALTER TABLE "OrderSession"
ADD COLUMN IF NOT EXISTS "aiMemory" JSONB NOT NULL DEFAULT '{"guests":[],"sharedPrefs":[],"budgetLimit":null,"orderedItems":[],"lastSuggestedIds":[]}'::jsonb;

CREATE TABLE IF NOT EXISTS "AIMessage" (
    "MessageID"       VARCHAR(64) PRIMARY KEY,
    "OrderSessionID"  VARCHAR(64) NOT NULL,
    "GuestID"         VARCHAR(64),
    "Role"            VARCHAR(16) NOT NULL CHECK ("Role" IN ('user', 'assistant')),
    "Content"         TEXT NOT NULL,
    "SuggestionsJson" JSONB,
    "CreatedAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "fk_aimessage_ordersession"
        FOREIGN KEY ("OrderSessionID")
        REFERENCES "OrderSession"("OrderSessionID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_aimessage_session_created"
    ON "AIMessage"("OrderSessionID", "CreatedAt");

COMMIT;
