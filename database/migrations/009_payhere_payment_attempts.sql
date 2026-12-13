-- ============================================================================
-- MIGRATION 009: PayHere card payment attempts and verified notifications
-- Additive and safe to re-run. Does not change any existing column, enum value
-- or order/session status. Requires the base schema (Bill, Restaurant).
--
-- Bill stays the single answer to "is this order paid?". A bill can have
-- several PaymentAttempt rows (one per PayHere checkout started). Each attempt
-- has its own unique Reference, which is what PayHere receives as order_id, so
-- every PayHere payment can be matched to exactly one attempt.
--
-- PaymentNotification keeps one row for every PayHere notification whose
-- signature was valid, including duplicates and rejected ones, for auditing.
--
-- No card number, CVV or expiry is ever stored. CardLast4 holds only the last
-- four digits of the masked number PayHere sends (e.g. ************1292).
-- Rollback: database/migrations/009_payhere_payment_attempts.down.sql
-- ============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_attempt_status_enum') THEN
    CREATE TYPE payment_attempt_status_enum AS ENUM (
      'INITIATED',   -- signed and sent to PayHere, no result yet
      'PENDING',     -- PayHere reported status 0 (still processing)
      'PAID',        -- verified PayHere success (status 2)
      'FAILED',      -- verified PayHere failure (status -2)
      'CANCELLED',   -- verified PayHere cancel (-1) or customer used the cancel link
      'CHARGEDBACK', -- verified PayHere chargeback (-3)
      'SUPERSEDED'   -- replaced by a newer attempt or by "Pay at table"
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "PaymentAttempt" (
    "AttemptID"         VARCHAR(64) PRIMARY KEY,
    "BillID"            VARCHAR(64) NOT NULL,
    "RestaurantID"      VARCHAR(64) NOT NULL,
    "Provider"          VARCHAR(32) NOT NULL DEFAULT 'PAYHERE',
    "Reference"         VARCHAR(64) NOT NULL,
    "MerchantID"        VARCHAR(64) NOT NULL,
    "Amount"            NUMERIC(10, 2) NOT NULL,
    "Currency"          CHAR(3) NOT NULL DEFAULT 'LKR',
    "Status"            payment_attempt_status_enum NOT NULL DEFAULT 'INITIATED',
    "ProviderPaymentID" VARCHAR(64),
    "ProviderMethod"    VARCHAR(32),
    "CardLast4"         VARCHAR(4),
    "StatusCode"        INTEGER,
    "StatusMessage"     VARCHAR(255),
    "RefundRequired"    BOOLEAN NOT NULL DEFAULT FALSE,
    "CreatedAt"         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "UpdatedAt"         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "NotifiedAt"        TIMESTAMPTZ,
    "PaidAt"            TIMESTAMPTZ,
    CONSTRAINT "fk_paymentattempt_bill"
        FOREIGN KEY ("BillID") REFERENCES "Bill"("BillID")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_paymentattempt_restaurant"
        FOREIGN KEY ("RestaurantID") REFERENCES "Restaurant"("RestaurantID")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "chk_paymentattempt_amount" CHECK ("Amount" > 0),
    CONSTRAINT "chk_paymentattempt_card_last4" CHECK ("CardLast4" IS NULL OR "CardLast4" ~ '^[0-9]{4}$'),
    CONSTRAINT "chk_paymentattempt_paid_at" CHECK ("Status" NOT IN ('PAID', 'CHARGEDBACK') OR "PaidAt" IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS "PaymentAttempt_Reference_key" ON "PaymentAttempt" ("Reference");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentAttempt_ProviderPaymentID_key" ON "PaymentAttempt" ("ProviderPaymentID");
CREATE INDEX IF NOT EXISTS "PaymentAttempt_BillID_CreatedAt_idx" ON "PaymentAttempt" ("BillID", "CreatedAt");
CREATE INDEX IF NOT EXISTS "PaymentAttempt_RestaurantID_CreatedAt_idx" ON "PaymentAttempt" ("RestaurantID", "CreatedAt");

CREATE TABLE IF NOT EXISTS "PaymentNotification" (
    "NotificationID"    VARCHAR(64) PRIMARY KEY,
    "AttemptID"         VARCHAR(64),
    "Provider"          VARCHAR(32) NOT NULL DEFAULT 'PAYHERE',
    "Reference"         VARCHAR(64) NOT NULL,
    "ProviderPaymentID" VARCHAR(64),
    "MerchantID"        VARCHAR(64) NOT NULL,
    "StatusCode"        INTEGER NOT NULL,
    "Amount"            NUMERIC(10, 2) NOT NULL,
    "Currency"          VARCHAR(8) NOT NULL,
    "Outcome"           VARCHAR(40) NOT NULL,
    "ReceivedAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "fk_paymentnotification_attempt"
        FOREIGN KEY ("AttemptID") REFERENCES "PaymentAttempt"("AttemptID")
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PaymentNotification_AttemptID_idx" ON "PaymentNotification" ("AttemptID");
CREATE INDEX IF NOT EXISTS "PaymentNotification_Reference_idx" ON "PaymentNotification" ("Reference");
CREATE INDEX IF NOT EXISTS "PaymentNotification_ReceivedAt_idx" ON "PaymentNotification" ("ReceivedAt");

-- Only the server (Prisma, service connection) may read or write these tables.
ALTER TABLE "PaymentAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentNotification" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "PaymentAttempt" FROM anon, authenticated;
REVOKE ALL ON "PaymentNotification" FROM anon, authenticated;

COMMIT;
