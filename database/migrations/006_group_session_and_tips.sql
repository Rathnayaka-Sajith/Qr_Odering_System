-- ============================================================================
-- MIGRATION 006: Shared Group Table Cart, Guest Display Names & Bill Breakdown
-- Non-breaking additive migration compatible with Admin & Super Admin.
-- ============================================================================

BEGIN;

-- 1. Display name for guests in a shared table session
ALTER TABLE "GuestCustomer"
  ADD COLUMN IF NOT EXISTS "DisplayName" VARCHAR(100) NOT NULL DEFAULT 'Guest';

-- 2. Track which diner in the table group ordered each item
ALTER TABLE "OrderItem"
  ADD COLUMN IF NOT EXISTS "AddedByName" VARCHAR(100);

-- 3. Store full checkout calculation breakdown on Bill (defaults keep legacy rows valid)
ALTER TABLE "Bill"
  ADD COLUMN IF NOT EXISTS "TipPercent"     INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "TipAmount"      DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS "TaxAmount"      DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS "DiscountAmount" DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

-- 4. Shared live table cart for multi-guest ordering before checkout
CREATE TABLE IF NOT EXISTS "TableCartItem" (
  "CartItemID"   VARCHAR(64) PRIMARY KEY,
  "RestaurantID" VARCHAR(64) NOT NULL,
  "TableID"      VARCHAR(64) NOT NULL,
  "CustomerID"   VARCHAR(64) NOT NULL,
  "GuestName"    VARCHAR(100) NOT NULL DEFAULT 'Guest',
  "ItemID"       VARCHAR(64) NOT NULL,
  "Quantity"     INTEGER NOT NULL DEFAULT 1 CHECK ("Quantity" > 0 AND "Quantity" <= 50),
  "CreatedAt"    TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  "UpdatedAt"    TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT "uq_table_cart_customer_item" UNIQUE ("TableID", "CustomerID", "ItemID"),
  CONSTRAINT "fk_tablecart_restaurant"
    FOREIGN KEY ("RestaurantID") REFERENCES "Restaurant"("RestaurantID") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "fk_tablecart_table"
    FOREIGN KEY ("TableID") REFERENCES "Table"("TableID") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "fk_tablecart_customer"
    FOREIGN KEY ("CustomerID") REFERENCES "Customer"("CustomerID") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "fk_tablecart_menuitem"
    FOREIGN KEY ("ItemID") REFERENCES "MenuItem"("ItemID") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_tablecart_table" ON "TableCartItem" ("TableID");
CREATE INDEX IF NOT EXISTS "idx_tablecart_table_customer" ON "TableCartItem" ("TableID", "CustomerID");

COMMIT;
