-- Cloudflare D1 Relational Schema for Fish From Fisherman
PRAGMA foreign_keys = ON;

-- 1. Products Table
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    matter TEXT,
    tag TEXT,
    price_per_kg REAL NOT NULL,
    stock_kg REAL NOT NULL DEFAULT 0,
    is_in_stock INTEGER NOT NULL DEFAULT 1,
    is_todays_special INTEGER NOT NULL DEFAULT 0,
    category TEXT DEFAULT 'marine-fish',
    image TEXT,
    video_url TEXT,
    recipe_json TEXT,
    updated_at TEXT NOT NULL
);

-- 2. Delivery Areas Table
CREATE TABLE IF NOT EXISTS delivery_areas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    distance_km REAL NOT NULL,
    fee REAL NOT NULL,
    per_km_rate REAL NOT NULL,
    is_base_zone INTEGER NOT NULL DEFAULT 0
);

-- 3. Pricing Configuration Table
CREATE TABLE IF NOT EXISTS pricing_config (
    id TEXT PRIMARY KEY DEFAULT 'global',
    port_name TEXT NOT NULL,
    base_km REAL NOT NULL,
    base_fee REAL NOT NULL,
    per_km_fee REAL NOT NULL,
    minimum_order_value_free_delivery REAL NOT NULL,
    weight_slab_kg REAL NOT NULL,
    cutting_fee_per_slab REAL NOT NULL,
    packaging_ice_fee_per_slab REAL NOT NULL,
    packaging_normal_fee_per_slab REAL NOT NULL
);

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    items_json TEXT NOT NULL,
    items_total REAL NOT NULL,
    delivery_distance_km REAL NOT NULL,
    delivery_fee REAL NOT NULL,
    grand_total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_verification',
    delivery_address TEXT NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
    special_instructions TEXT,
    fulfillment_tier TEXT NOT NULL DEFAULT 'general_order',
    scheduled_delivery_time TEXT,
    user_id TEXT,
    user_order_number INTEGER,
    reward_applied INTEGER NOT NULL DEFAULT 0,
    reward_title TEXT,
    reward_details TEXT,
    reward_discount_inr REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- 5. Users Table (Phone + Password Authentication & 5th Order Tracking)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT,
    address TEXT,
    order_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- 6. Reward Configuration Table
CREATE TABLE IF NOT EXISTS reward_config (
    id TEXT PRIMARY KEY DEFAULT 'global',
    enabled INTEGER NOT NULL DEFAULT 1,
    order_interval INTEGER NOT NULL DEFAULT 5,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    discount_type TEXT NOT NULL DEFAULT 'percentage',
    discount_value REAL NOT NULL DEFAULT 15,
    reward_item_id TEXT,
    reward_item_name TEXT,
    reward_item_quantity TEXT,
    reward_item_image TEXT,
    offer_badge TEXT,
    updated_at TEXT NOT NULL
);

-- 5. Customer Notification Logs Table
CREATE TABLE IF NOT EXISTS notification_logs (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    sent_at TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'WhatsApp',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_order_id ON notification_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
