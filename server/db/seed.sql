-- Thrippekulam Palace Seed Data

-- Default users (passwords will be hashed by the app)
-- admin/admin123, kitchen/kitchen123
INSERT OR IGNORE INTO users (username, password_hash, role, display_name) VALUES
('admin', '$ADMIN_HASH$', 'admin', 'Owner'),
('kitchen', '$KITCHEN_HASH$', 'kitchen', 'Kitchen Staff');

-- Tables: 6 AC + 6 Non-AC
INSERT OR IGNORE INTO tables (table_number, zone, capacity) VALUES
(1, 'AC', 4), (2, 'AC', 4), (3, 'AC', 6), (4, 'AC', 4), (5, 'AC', 6), (6, 'AC', 8);

-- Categories
INSERT OR IGNORE INTO categories (id, name, icon, display_order, is_active) VALUES
(1, 'Specials', '🔥', 1, 1),
(2, 'In Offer', '🏷️', 2, 1),
(3, 'Seafood', '🐟', 3, 1),
(4, 'Meat', '🥩', 4, 1),
(5, 'Curries', '🫕', 5, 1),
(6, 'Sides & Staples', '🍚', 6, 1),
(7, 'Beverages', '🥤', 7, 1);

-- Menu Items
-- Specials
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(1, 'Kappa & Meen Curry Combo', 'Our signature! Boiled tapioca with fiery red fish curry cooked in clay pot with kudampuli', 280, 1, 0, 1, 0, NULL, 120, 1),
(2, 'Toddy Shop Special Thali', 'A grand feast - Rice, fish curry, beef fry, avial, thoran, pickle, papadam & payasam', 450, 1, 0, 1, 0, NULL, 200, 2),
(3, 'Karimeen Pollichathu', 'Pearl spot fish marinated in spicy masala, wrapped in banana leaf & grilled to perfection', 380, 1, 0, 1, 0, NULL, 170, 3);

-- In Offer
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(4, 'Prawns Roast', 'Juicy prawns tossed in caramelized onion masala with curry leaves', 320, 2, 0, 0, 1, 249, 140, 1),
(5, 'Duck Roast', 'Slow-cooked duck with black pepper, ginger & roasted coconut gravy', 350, 2, 0, 0, 1, 279, 160, 2),
(6, 'Beef Ularthiyathu', 'Tender beef dry fry with coconut slivers, curry leaves & roasted spices', 260, 2, 0, 0, 1, 199, 100, 3);

-- Seafood
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(7, 'Fish Fry (Sardine)', 'Crispy fried sardines with spicy masala coating', 180, 3, 0, 0, 0, NULL, 70, 1),
(8, 'Njandu Curry', 'Fragrant crab curry in thick chili-rich gravy with coconut milk', 340, 3, 0, 0, 0, NULL, 150, 2),
(9, 'Kakka Irachi Fry', 'Mussels stir-fried with grated coconut, curry leaves & spices', 220, 3, 0, 0, 0, NULL, 90, 3),
(10, 'Meen Mulakittathu', 'Traditional red fish curry with kudampuli & Kashmiri chili', 240, 3, 0, 0, 0, NULL, 100, 4),
(11, 'Koonthal Roast', 'Squid roasted in thick spicy masala with onions', 280, 3, 0, 0, 0, NULL, 110, 5),
(12, 'Chemeen Theeyal', 'Prawns in roasted coconut gravy with tamarind', 300, 3, 0, 0, 0, NULL, 130, 6);

-- Meat
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(13, 'Beef Fry', 'Classic Kerala beef fry with coconut pieces & curry leaves', 240, 4, 0, 0, 0, NULL, 100, 1),
(14, 'Pork Roast', 'Tender pork slow-cooked in its own fat with vinegar & spices', 260, 4, 0, 0, 0, NULL, 110, 2),
(15, 'Chicken Fry', 'Country chicken fried crispy with Kerala spice blend', 220, 4, 0, 0, 0, NULL, 90, 3),
(16, 'Mutton Curry', 'Slow-cooked mutton in rich coconut & spice gravy', 320, 4, 0, 0, 0, NULL, 150, 4),
(17, 'Nadan Kozhi Curry', 'Traditional Kerala chicken curry with coconut milk', 200, 4, 0, 0, 0, NULL, 80, 5);

-- Curries
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(18, 'Sambar', 'Traditional lentil & vegetable stew with tamarind', 80, 5, 1, 0, 0, NULL, 30, 1),
(19, 'Avial', 'Mixed vegetables in coconut & yogurt gravy with curry leaves', 120, 5, 1, 0, 0, NULL, 45, 2),
(20, 'Fish Moilee', 'Mild coconut milk fish curry with green chili & turmeric', 260, 5, 0, 0, 0, NULL, 110, 3);

-- Sides & Staples
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(21, 'Kappa Puzhukku', 'Mashed boiled tapioca with coconut & turmeric', 60, 6, 1, 0, 0, NULL, 20, 1),
(22, 'Appam (2 pcs)', 'Soft fermented rice pancakes with lacy edges', 50, 6, 1, 0, 0, NULL, 15, 2),
(23, 'Puttu & Kadala', 'Steamed rice cylinders with coconut, served with black chickpea curry', 100, 6, 1, 0, 0, NULL, 35, 3),
(24, 'Porotta (2 pcs)', 'Flaky layered Kerala parotta', 40, 6, 1, 0, 0, NULL, 12, 4),
(25, 'Rice', 'Steamed Kerala matta rice', 40, 6, 1, 0, 0, NULL, 15, 5),
(26, 'Chammanthi', 'Spicy coconut chutney with shallots & dry red chili', 30, 6, 1, 0, 0, NULL, 8, 6);

-- Beverages
INSERT OR IGNORE INTO menu_items (id, name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, display_order) VALUES
(27, 'Fresh Toddy', 'Sweet fresh palm toddy - the house special', 60, 7, 1, 0, 0, NULL, 20, 1),
(28, 'Fermented Toddy', 'Naturally fermented sour toddy with a kick', 80, 7, 1, 0, 0, NULL, 25, 2),
(29, 'Lime Soda', 'Fresh lime with soda water - sweet or salt', 40, 7, 1, 0, 0, NULL, 10, 3),
(30, 'Sambharam', 'Spiced buttermilk with ginger, green chili & curry leaves', 30, 7, 1, 0, 0, NULL, 8, 4),
(31, 'Sulaimani Tea', 'Aromatic black tea with lemon, spices & a touch of honey', 40, 7, 1, 0, 0, NULL, 10, 5),
(32, 'Water Bottle', 'Packaged drinking water 1L', 20, 7, 1, 0, 0, NULL, 10, 6);

-- Stock for all items (initial stock)
INSERT OR IGNORE INTO stock (menu_item_id, quantity, unit, low_threshold) VALUES
(1, 50, 'portions', 10),
(2, 30, 'portions', 5),
(3, 20, 'portions', 5),
(4, 25, 'portions', 5),
(5, 15, 'portions', 3),
(6, 40, 'portions', 8),
(7, 60, 'portions', 10),
(8, 15, 'portions', 3),
(9, 30, 'portions', 5),
(10, 35, 'portions', 8),
(11, 20, 'portions', 5),
(12, 25, 'portions', 5),
(13, 50, 'portions', 10),
(14, 30, 'portions', 5),
(15, 40, 'portions', 8),
(16, 20, 'portions', 5),
(17, 35, 'portions', 8),
(18, 60, 'portions', 10),
(19, 40, 'portions', 8),
(20, 25, 'portions', 5),
(21, 80, 'portions', 15),
(22, 100, 'portions', 20),
(23, 40, 'portions', 8),
(24, 120, 'portions', 20),
(25, 150, 'portions', 25),
(26, 80, 'portions', 15),
(27, 100, 'glasses', 20),
(28, 80, 'glasses', 15),
(29, 60, 'glasses', 10),
(30, 50, 'glasses', 10),
(31, 60, 'cups', 10),
(32, 48, 'bottles', 10);

-- Insert some sample daily summaries for demo analytics
INSERT OR IGNORE INTO daily_summary (date, total_sales, total_orders, total_customers, total_cost, total_profit) VALUES
('2026-05-06', 18500, 42, 35, 7800, 10700),
('2026-05-07', 22300, 51, 44, 9400, 12900),
('2026-05-08', 15800, 36, 30, 6700, 9100),
('2026-05-09', 28400, 64, 52, 12000, 16400),
('2026-05-10', 31200, 72, 58, 13200, 18000),
('2026-05-11', 26700, 61, 49, 11300, 15400),
('2026-05-12', 8500, 19, 16, 3600, 4900);
