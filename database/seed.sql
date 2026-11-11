-- ============================================================================
-- Q-MENU ORDERING SYSTEM — POSTGRESQL SEED DATA (MATCHING EER SCHEMA)
-- ============================================================================

BEGIN;

-- 1. SuperAdmin
INSERT INTO "SuperAdmin" ("SuperAdminID", "Name", "Email", "PasswordHash")
VALUES ('SA-001', 'System Super Admin', 'superadmin@qmenu.lk', '$2b$10$hashedpasswordsuperadmin')
ON CONFLICT ("SuperAdminID") DO NOTHING;

-- 2. Restaurant
INSERT INTO "Restaurant" (
  "RestaurantID", "SuperAdminID", "Name", "AddressNumber", "AddressRoad", "AddressCity", "SubscriptionStatus", "POS_key"
) VALUES (
  'le-bistro', 'SA-001', 'Colombo Bistro', 'No. 42', 'Galle Road', 'Colombo 03', 'ACTIVE', 'POS-KEY-CB-001'
)
ON CONFLICT ("RestaurantID") DO NOTHING;

-- 2b. RestaurantContact (Multivalued ContactNum)
INSERT INTO "RestaurantContact" ("RestaurantID", "ContactNum") VALUES
  ('le-bistro', '+94 11 234 5678'),
  ('le-bistro', '+94 77 123 4567')
ON CONFLICT ("RestaurantID", "ContactNum") DO NOTHING;

-- 3. RestaurantAdmin
INSERT INTO "RestaurantAdmin" ("AdminID", "RestaurantID", "Name", "Email", "Password", "Role")
VALUES ('ADM-001', 'le-bistro', 'Kasun Perera', 'admin@colombobistro.lk', '$2b$10$hashedpasswordadmin', 'MANAGER')
ON CONFLICT ("AdminID") DO NOTHING;

-- 4. Table
INSERT INTO "Table" ("TableID", "RestaurantID", "TableNumber", "QRCodeString", "Status") VALUES
  ('TBL-12', 'le-bistro', 12, 'https://qmenu.lk/le-bistro/menu?table=12', 'OCCUPIED'),
  ('TBL-01', 'le-bistro', 1, 'https://qmenu.lk/le-bistro/menu?table=1', 'AVAILABLE')
ON CONFLICT ("TableID") DO NOTHING;

-- 5. MenuItem (All 12 Colombo Bistro items)
INSERT INTO "MenuItem" ("ItemID", "RestaurantID", "Name", "Description", "Price", "AvailabilityStatus") VALUES
  ('ITEM-1',  'le-bistro', 'Kottu Roti',                'Classic Sri Lankan street food made with chopped flatbread, vegetables, egg, and spicy curry.', 1200.00, 'AVAILABLE'),
  ('ITEM-2',  'le-bistro', 'Hoppers (Appam)',           'Crispy bowl-shaped pancakes made from fermented rice flour and coconut milk.', 100.00,  'AVAILABLE'),
  ('ITEM-3',  'le-bistro', 'Kiribath (Milk Rice)',      'Traditional Sri Lankan dish made by cooking rice with rich coconut milk, served in diamond shapes.', 600.00,  'AVAILABLE'),
  ('ITEM-4',  'le-bistro', 'Lamprais',                  'A Dutch Burgher delicacy featuring rice, mixed meat curry, blachan, and sambal baked in a banana leaf.', 1800.00, 'AVAILABLE'),
  ('ITEM-5',  'le-bistro', 'String Hoppers (Idiyappam)','Steamed rice flour noodles pressed into delicate circular mats.', 400.00,  'AVAILABLE'),
  ('ITEM-6',  'le-bistro', 'Watalappam',                'Rich coconut custard pudding made with coconut milk, kithul jaggery, cashew nuts, and warm spices.', 500.00,  'AVAILABLE'),
  ('ITEM-7',  'le-bistro', 'Pol Sambol',                'A fiery, tangy condiment made from freshly grated coconut, red chilies, onion, and lime juice.', 250.00,  'AVAILABLE'),
  ('ITEM-8',  'le-bistro', 'Chicken Curry',             'Flavorful Sri Lankan chicken curry cooked in coconut milk with a rich blend of roasted spices.', 850.00,  'AVAILABLE'),
  ('ITEM-9',  'le-bistro', 'Dhal Curry (Parippu)',      'Comforting red lentil curry simmered in light coconut milk with turmeric, curry leaves, and mustard seeds.', 400.00,  'AVAILABLE'),
  ('ITEM-10', 'le-bistro', 'Parippu Vada',              'Crunchy and spicy deep-fried lentil fritters packed with onions and chilies.', 300.00,  'AVAILABLE'),
  ('ITEM-11', 'le-bistro', 'Fish Curry',                'Spicy and sour fish curry cooked with goraka (garcinia) and an aromatic blend of spices.', 950.00,  'AVAILABLE'),
  ('ITEM-12', 'le-bistro', 'Sri Lankan Rice and Curry', 'A complete meal of boiled rice served with a variety of vegetable curries, dhal, sambol, and papadam.', 700.00,  'AVAILABLE')
ON CONFLICT ("ItemID") DO NOTHING;

-- 6. Tag & MenuItemTag (M:N Tagged)
INSERT INTO "Tag" ("tagID", "Name", "Description") VALUES
  ('TAG-SPICY',   'Spicy',        'Prepared with roasted Sri Lankan chilies and spices'),
  ('TAG-VEG',     'Vegetarian',   'Suitable for vegetarians'),
  ('TAG-POPULAR', 'Chef Special', 'Most ordered signature dish')
ON CONFLICT ("tagID") DO NOTHING;

INSERT INTO "MenuItemTag" ("ItemID", "tagID") VALUES
  ('ITEM-1',  'TAG-SPICY'),
  ('ITEM-1',  'TAG-POPULAR'),
  ('ITEM-4',  'TAG-POPULAR'),
  ('ITEM-9',  'TAG-VEG'),
  ('ITEM-10', 'TAG-VEG')
ON CONFLICT ("ItemID", "tagID") DO NOTHING;

-- 7. Customer (Supertype) + GuestCustomer & RegisteredCustomer (Disjoint Subtypes)
INSERT INTO "Customer" ("CustomerID", "CustomerType") VALUES
  ('CUST-REG-001',   'REGISTERED'),
  ('CUST-GUEST-001', 'GUEST')
ON CONFLICT ("CustomerID") DO NOTHING;

INSERT INTO "RegisteredCustomer" ("CustomerID", "Name", "Email", "Phone", "Password", "LoyaltyPoints")
VALUES ('CUST-REG-001', 'Atheeb', 'atheeb@example.com', '+94 77 987 6543', '$2b$10$hashedpasswordcust', 250)
ON CONFLICT ("CustomerID") DO NOTHING;

INSERT INTO "GuestCustomer" ("CustomerID", "GuestToken", "DeviceInfo")
VALUES ('CUST-GUEST-001', 'GUEST-TOKEN-TBL12-XYZ', 'iPhone 16 Pro / Safari iOS')
ON CONFLICT ("CustomerID") DO NOTHING;

-- 8. Offer & RegisteredCustomerOffer (Eligible M:N)
INSERT INTO "Offer" ("OfferID", "ItemID", "DiscountType", "Value", "Criteria")
VALUES ('OFFER-500', 'ITEM-1', 'FIXED_AMOUNT', 500.00, 'Group Order Promo above Rs. 1500')
ON CONFLICT ("OfferID") DO NOTHING;

INSERT INTO "RegisteredCustomerOffer" ("CustomerID", "OfferID")
VALUES ('CUST-REG-001', 'OFFER-500')
ON CONFLICT ("CustomerID", "OfferID") DO NOTHING;

-- 9. OrderSession
INSERT INTO "OrderSession" ("OrderSessionID", "TableID", "CustomerID", "SessionStatus", "StartedType", "CheckoutToken")
VALUES ('ORD-7548214', 'TBL-12', 'CUST-REG-001', 'ACTIVE', 'QR_SCAN', 'CHK-TOKEN-7548214')
ON CONFLICT ("OrderSessionID") DO NOTHING;

-- 10. OrderItem
INSERT INTO "OrderItem" ("OrderItemID", "OrderSessionID", "ItemID", "Quantity", "Subtotal", "OrderStatus") VALUES
  ('OI-001', 'ORD-7548214', 'ITEM-1', 1, 1200.00, 'PLACED'),
  ('OI-002', 'ORD-7548214', 'ITEM-5', 2, 800.00,  'CONFIRMED')
ON CONFLICT ("OrderItemID") DO NOTHING;

-- 11. Bill
INSERT INTO "Bill" ("BillID", "OrderSessionID", "CustomerID", "OfferID", "TotalAmount", "FinalAmount", "PaymentMethod", "PaymentStatus")
VALUES ('BILL-7548214', 'ORD-7548214', 'CUST-REG-001', 'OFFER-500', 2950.00, 2951.50, 'PAYHERE', 'PENDING')
ON CONFLICT ("BillID") DO NOTHING;

-- 12. POS_Sync
INSERT INTO "POS_Sync" ("SyncID", "BillID", "SyncStatus", "ErrorMessage")
VALUES ('SYNC-001', 'BILL-7548214', 'SUCCESS', NULL)
ON CONFLICT ("SyncID") DO NOTHING;

COMMIT;
