-- ============================================================================
-- Q-MENU ORDERING SYSTEM — POSTGRESQL DATABASE SCHEMA (FROM EER DIAGRAM)
-- Engine: PostgreSQL 15+ (3NF / BCNF Normalized)
-- ============================================================================

BEGIN;

-- ── 0. Native PostgreSQL Enum Types ─────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE subscription_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'TRIAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE admin_role_enum AS ENUM ('OWNER', 'MANAGER', 'STAFF', 'CASHIER', 'KITCHEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE table_status_enum AS ENUM ('AVAILABLE', 'OCCUPIED', 'RESERVED', 'INACTIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE availability_status_enum AS ENUM ('AVAILABLE', 'SOLD_OUT', 'HIDDEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE customer_type_enum AS ENUM ('GUEST', 'REGISTERED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE session_status_enum AS ENUM ('ACTIVE', 'CHECKOUT_LOCKED', 'COMPLETED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE order_status_enum AS ENUM ('PLACED', 'CONFIRMED', 'PREPARING', 'PREPARED', 'SERVED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE discount_type_enum AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT', 'BOGO', 'LOYALTY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE payment_method_enum AS ENUM ('CASH', 'CARD', 'PAYHERE', 'SPLIT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE payment_status_enum AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE sync_status_enum AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'RETRYING');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ── 1. SuperAdmin ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "SuperAdmin" (
    "SuperAdminID"   VARCHAR(64) PRIMARY KEY,
    "Name"           VARCHAR(150) NOT NULL,
    "Email"          VARCHAR(255) NOT NULL UNIQUE,
    "PasswordHash"   TEXT NOT NULL
);

-- ── 2. Restaurant ───────────────────────────────────────────────────────────
-- Composite attribute `Address` flattened into (AddressNumber, AddressRoad, AddressCity).
-- Total participation in `Manages` (1 SuperAdmin : N Restaurant) enforced via NOT NULL SuperAdminID.
CREATE TABLE IF NOT EXISTS "Restaurant" (
    "RestaurantID"       VARCHAR(64) PRIMARY KEY,
    "SuperAdminID"       VARCHAR(64) NOT NULL,
    "Name"               VARCHAR(200) NOT NULL,
    "AddressNumber"      VARCHAR(50) NOT NULL,
    "AddressRoad"        VARCHAR(200) NOT NULL,
    "AddressCity"        VARCHAR(100) NOT NULL,
    "SubscriptionStatus" subscription_status_enum NOT NULL DEFAULT 'ACTIVE',
    "POS_key"            VARCHAR(255) UNIQUE,
    CONSTRAINT "fk_restaurant_superadmin"
        FOREIGN KEY ("SuperAdminID")
        REFERENCES "SuperAdmin"("SuperAdminID")
        ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ── 2b. RestaurantContact (Multivalued Attribute `ContactNum` on Restaurant) ─
CREATE TABLE IF NOT EXISTS "RestaurantContact" (
    "ContactID"      SERIAL PRIMARY KEY,
    "RestaurantID"   VARCHAR(64) NOT NULL,
    "ContactNum"     VARCHAR(30) NOT NULL,
    CONSTRAINT "uq_restaurant_contact" UNIQUE ("RestaurantID", "ContactNum"),
    CONSTRAINT "fk_contact_restaurant"
        FOREIGN KEY ("RestaurantID")
        REFERENCES "Restaurant"("RestaurantID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 3. RestaurantAdmin ──────────────────────────────────────────────────────
-- Weak/Dependent entity handled by 1 Restaurant : N RestaurantAdmin (`Handle` relationship)
CREATE TABLE IF NOT EXISTS "RestaurantAdmin" (
    "AdminID"      VARCHAR(64) PRIMARY KEY,
    "RestaurantID" VARCHAR(64) NOT NULL,
    "Name"         VARCHAR(150) NOT NULL,
    "Email"        VARCHAR(255) NOT NULL UNIQUE,
    "Password"     TEXT NOT NULL,
    "Role"         admin_role_enum NOT NULL DEFAULT 'MANAGER',
    CONSTRAINT "fk_admin_restaurant"
        FOREIGN KEY ("RestaurantID")
        REFERENCES "Restaurant"("RestaurantID")
        ON DELETE CASCADE ON UPDATE CASCADE
);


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

-- ── 4. Table (`Has`: 1 Restaurant : N Table) ────────────────────────────────
CREATE TABLE IF NOT EXISTS "Table" (
    "TableID"      VARCHAR(64) PRIMARY KEY,
    "RestaurantID" VARCHAR(64) NOT NULL,
    "TableNumber"  INTEGER NOT NULL CHECK ("TableNumber" > 0),
    "QRCodeString" TEXT NOT NULL UNIQUE,
    "Status"       table_status_enum NOT NULL DEFAULT 'AVAILABLE',
    "Seats"        INTEGER NOT NULL DEFAULT 4,
    "Shape"        VARCHAR(50) NOT NULL DEFAULT 'Square',
    "Location"     VARCHAR(100) NOT NULL DEFAULT 'Main Hall',
    CONSTRAINT "uq_restaurant_tablenumber" UNIQUE ("RestaurantID", "TableNumber"),
    CONSTRAINT "fk_table_restaurant"
        FOREIGN KEY ("RestaurantID")
        REFERENCES "Restaurant"("RestaurantID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 5. MenuItem (`Has`: 1 Restaurant : N MenuItem, Total Participation) ─────
CREATE TABLE IF NOT EXISTS "MenuItem" (
    "ItemID"             VARCHAR(64) PRIMARY KEY,
    "RestaurantID"       VARCHAR(64) NOT NULL,
    "Name"               VARCHAR(200) NOT NULL,
    "Description"        TEXT,
    "Price"              NUMERIC(10, 2) NOT NULL CHECK ("Price" >= 0),
    "AvailabilityStatus" availability_status_enum NOT NULL DEFAULT 'AVAILABLE',
    "Category"           VARCHAR(100) NOT NULL DEFAULT 'Main Course',
    "ImageURL"           TEXT,
    CONSTRAINT "fk_menuitem_restaurant"
        FOREIGN KEY ("RestaurantID")
        REFERENCES "Restaurant"("RestaurantID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 6. Tag ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "Tag" (
    "tagID"       VARCHAR(64) PRIMARY KEY,
    "Name"        VARCHAR(100) NOT NULL UNIQUE,
    "Description" TEXT
);

-- ── 6b. MenuItemTag (`Tagged`: M:N between MenuItem and Tag) ────────────────
CREATE TABLE IF NOT EXISTS "MenuItemTag" (
    "ItemID" VARCHAR(64) NOT NULL,
    "tagID"  VARCHAR(64) NOT NULL,
    PRIMARY KEY ("ItemID", "tagID"),
    CONSTRAINT "fk_menuitemtag_item"
        FOREIGN KEY ("ItemID")
        REFERENCES "MenuItem"("ItemID")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "fk_menuitemtag_tag"
        FOREIGN KEY ("tagID")
        REFERENCES "Tag"("tagID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 7. Customer (Supertype in Disjoint Specialization `d`) ──────────────────
CREATE TABLE IF NOT EXISTS "Customer" (
    "CustomerID"   VARCHAR(64) PRIMARY KEY,
    "CustomerType" customer_type_enum NOT NULL,
    "CreatedAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 7a. GuestCustomer (Subtype of Customer via Disjoint Specialization `d`) ─
CREATE TABLE IF NOT EXISTS "GuestCustomer" (
    "CustomerID" VARCHAR(64) PRIMARY KEY,
    "GuestToken" VARCHAR(255) NOT NULL UNIQUE,
    "DeviceInfo" TEXT,
    CONSTRAINT "fk_guest_customer"
        FOREIGN KEY ("CustomerID")
        REFERENCES "Customer"("CustomerID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 7b. RegisteredCustomer (Subtype of Customer via Disjoint `d`) ───────────
CREATE TABLE IF NOT EXISTS "RegisteredCustomer" (
    "CustomerID"    VARCHAR(64) PRIMARY KEY,
    "Name"          VARCHAR(150) NOT NULL,
    "Email"         VARCHAR(255) NOT NULL UNIQUE,
    "Phone"         VARCHAR(30),
    "Password"      TEXT NOT NULL,
    "LoyaltyPoints" INTEGER NOT NULL DEFAULT 0 CHECK ("LoyaltyPoints" >= 0),
    "RegisteredAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "fk_registered_customer"
        FOREIGN KEY ("CustomerID")
        REFERENCES "Customer"("CustomerID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 8. OrderSession (`OderSession` in EER diagram) ──────────────────────────
-- `Generates`: 1 Table : N OrderSession (Total participation)
-- `Gets`: 1 Customer : N OrderSession (Total participation)
CREATE TABLE IF NOT EXISTS "OrderSession" (
    "OrderSessionID" VARCHAR(64) PRIMARY KEY,
    "TableID"        VARCHAR(64) NOT NULL,
    "CustomerID"     VARCHAR(64) NOT NULL,
    "SessionStatus"  session_status_enum NOT NULL DEFAULT 'ACTIVE',
    "StartedType"    VARCHAR(50) NOT NULL DEFAULT 'QR_SCAN',
    "CheckoutToken"  VARCHAR(255) UNIQUE,
    "aiMemory"       JSONB NOT NULL DEFAULT '{"guests":[],"sharedPrefs":[],"budgetLimit":null,"orderedItems":[],"lastSuggestedIds":[]}'::jsonb,
    CONSTRAINT "fk_ordersession_table"
        FOREIGN KEY ("TableID")
        REFERENCES "Table"("TableID")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_ordersession_customer"
        FOREIGN KEY ("CustomerID")
        REFERENCES "Customer"("CustomerID")
        ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ── 8b. AIMessage (Persistent Session Message Log linked to OrderSession) ──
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

-- ── 9. OrderItem (`OderItem` in EER diagram) ────────────────────────────────
-- `Contains`: 1 OrderSession : M OrderItem
-- `Oders`: 1 MenuItem : N OrderItem
CREATE TABLE IF NOT EXISTS "OrderItem" (
    "OrderItemID"    VARCHAR(64) PRIMARY KEY,
    "OrderSessionID" VARCHAR(64) NOT NULL,
    "ItemID"         VARCHAR(64) NOT NULL,
    "Quantity"       INTEGER NOT NULL DEFAULT 1 CHECK ("Quantity" > 0),
    "OrderTime"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "Subtotal"       NUMERIC(10, 2) NOT NULL CHECK ("Subtotal" >= 0),
    "OrderStatus"    order_status_enum NOT NULL DEFAULT 'PLACED',
    CONSTRAINT "fk_orderitem_session"
        FOREIGN KEY ("OrderSessionID")
        REFERENCES "OrderSession"("OrderSessionID")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "fk_orderitem_menuitem"
        FOREIGN KEY ("ItemID")
        REFERENCES "MenuItem"("ItemID")
        ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ── 10. Offer (`Produce`: 1 MenuItem : N Offer) ─────────────────────────────
CREATE TABLE IF NOT EXISTS "Offer" (
    "OfferID"      VARCHAR(64) PRIMARY KEY,
    "ItemID"       VARCHAR(64),
    "DiscountType" discount_type_enum NOT NULL,
    "Value"        NUMERIC(10, 2) NOT NULL CHECK ("Value" >= 0),
    "Criteria"     TEXT,
    CONSTRAINT "fk_offer_menuitem"
        FOREIGN KEY ("ItemID")
        REFERENCES "MenuItem"("ItemID")
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- ── 10b. RegisteredCustomerOffer (`Eligible`: M:N RegisteredCustomer & Offer)
CREATE TABLE IF NOT EXISTS "RegisteredCustomerOffer" (
    "CustomerID" VARCHAR(64) NOT NULL,
    "OfferID"    VARCHAR(64) NOT NULL,
    PRIMARY KEY ("CustomerID", "OfferID"),
    CONSTRAINT "fk_regcustoffer_customer"
        FOREIGN KEY ("CustomerID")
        REFERENCES "RegisteredCustomer"("CustomerID")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "fk_regcustoffer_offer"
        FOREIGN KEY ("OfferID")
        REFERENCES "Offer"("OfferID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── 11. Bill ────────────────────────────────────────────────────────────────
-- `Includes`: 1 OrderSession : 1 Bill (OrderSessionID UNIQUE NOT NULL)
-- `Receives`: Customer receives Bill (CustomerID NOT NULL)
-- `Places`: N Bill : 1 Offer (OfferID NULLABLE)
CREATE TABLE IF NOT EXISTS "Bill" (
    "BillID"         VARCHAR(64) PRIMARY KEY,
    "OrderSessionID" VARCHAR(64) NOT NULL UNIQUE,
    "CustomerID"     VARCHAR(64) NOT NULL,
    "OfferID"        VARCHAR(64),
    "TotalAmount"    NUMERIC(10, 2) NOT NULL CHECK ("TotalAmount" >= 0),
    "FinalAmount"    NUMERIC(10, 2) NOT NULL CHECK ("FinalAmount" >= 0),
    "PaymentMethod"  payment_method_enum NOT NULL,
    "PaymentStatus"  payment_status_enum NOT NULL DEFAULT 'PENDING',
    CONSTRAINT "fk_bill_ordersession"
        FOREIGN KEY ("OrderSessionID")
        REFERENCES "OrderSession"("OrderSessionID")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_bill_customer"
        FOREIGN KEY ("CustomerID")
        REFERENCES "Customer"("CustomerID")
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_bill_offer"
        FOREIGN KEY ("OfferID")
        REFERENCES "Offer"("OfferID")
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- ── 12. POS_Sync (`Relationship`: 1 Bill : N POS_Sync) ──────────────────────
CREATE TABLE IF NOT EXISTS "POS_Sync" (
    "SyncID"        VARCHAR(64) PRIMARY KEY,
    "BillID"        VARCHAR(64) NOT NULL,
    "SyncStatus"    sync_status_enum NOT NULL DEFAULT 'PENDING',
    "ErrorMessage"  TEXT,
    "SyncTimeStamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "fk_possync_bill"
        FOREIGN KEY ("BillID")
        REFERENCES "Bill"("BillID")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── Performance Indexes ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS "idx_restaurant_superadmin" ON "Restaurant"("SuperAdminID");
CREATE INDEX IF NOT EXISTS "idx_restaurantadmin_restaurant" ON "RestaurantAdmin"("RestaurantID");
CREATE INDEX IF NOT EXISTS "idx_table_restaurant" ON "Table"("RestaurantID");
CREATE INDEX IF NOT EXISTS "idx_menuitem_restaurant" ON "MenuItem"("RestaurantID");
CREATE INDEX IF NOT EXISTS "idx_ordersession_table" ON "OrderSession"("TableID");
CREATE INDEX IF NOT EXISTS "idx_ordersession_customer" ON "OrderSession"("CustomerID");
CREATE INDEX IF NOT EXISTS "idx_aimessage_session_created" ON "AIMessage"("OrderSessionID", "CreatedAt");
CREATE INDEX IF NOT EXISTS "idx_orderitem_session" ON "OrderItem"("OrderSessionID");
CREATE INDEX IF NOT EXISTS "idx_orderitem_menuitem" ON "OrderItem"("ItemID");
CREATE INDEX IF NOT EXISTS "idx_bill_customer" ON "Bill"("CustomerID");
CREATE INDEX IF NOT EXISTS "idx_bill_offer" ON "Bill"("OfferID");
CREATE INDEX IF NOT EXISTS "idx_possync_bill" ON "POS_Sync"("BillID");


ALTER TABLE public."Bill" ADD COLUMN IF NOT EXISTS "PaidAt" timestamptz;

CREATE OR REPLACE FUNCTION public.set_bill_paid_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW."PaymentStatus" = 'PAID' THEN
    IF TG_OP = 'INSERT' OR OLD."PaymentStatus" IS DISTINCT FROM NEW."PaymentStatus" THEN
      NEW."PaidAt" := COALESCE(NEW."PaidAt", CURRENT_TIMESTAMP);
    END IF;
  ELSE
    NEW."PaidAt" := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER bill_set_paid_at
BEFORE INSERT OR UPDATE OF "PaymentStatus" ON public."Bill"
FOR EACH ROW EXECUTE FUNCTION public.set_bill_paid_at();

CREATE INDEX IF NOT EXISTS idx_bill_paid_at ON public."Bill" ("PaidAt");

-- These legacy tables are accessed through the trusted backend. They may
-- be absent on new installations that only have the Q-Menu schema.
DO $$
DECLARE
  relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY['Branch', 'User', 'POSConnection', 'AuditLog', 'RestaurantTheme']
  LOOP
    IF to_regclass(format('public.%I', relation_name)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', relation_name);
      EXECUTE format('REVOKE ALL PRIVILEGES ON public.%I FROM PUBLIC, anon, authenticated', relation_name);
    END IF;
  END LOOP;
END;
$$;
COMMIT;
