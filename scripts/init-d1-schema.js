const fs = require('fs');
const path = require('path');

// Read .env manually
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*"(.*)"\s*$/) || line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (match) {
      process.env[match[1]] = match[2];
    }
  });
}

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;
const dbId = process.env.CLOUDFLARE_D1_DATABASE_ID;

if (!accountId || !apiToken || !dbId) {
  console.error("❌ Missing Cloudflare environment variables in .env");
  process.exit(1);
}

const statements = [
  // 1. Products Table
  `CREATE TABLE IF NOT EXISTS products (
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
  )`,

  // 2. Delivery Areas Table
  `CREATE TABLE IF NOT EXISTS delivery_areas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    distance_km REAL NOT NULL,
    fee REAL NOT NULL,
    per_km_rate REAL NOT NULL,
    is_base_zone INTEGER NOT NULL DEFAULT 0
  )`,

  // 3. Pricing Configuration Table
  `CREATE TABLE IF NOT EXISTS pricing_config (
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
  )`,

  // 4. Orders Table
  `CREATE TABLE IF NOT EXISTS orders (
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
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,

  // 5. Customer Notification Logs Table
  `CREATE TABLE IF NOT EXISTS notification_logs (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    sent_at TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'WhatsApp',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`,

  // Indexes
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_notification_order_id ON notification_logs(order_id)`
];

async function initSchema() {
  console.log("=================================================");
  console.log("🛠️ INITIALIZING CLOUDFLARE D1 SCHEMA VIA REST API");
  console.log("=================================================");

  for (let i = 0; i < statements.length; i++) {
    const sql = statements[i];
    console.log(`Executing statement ${i + 1}/${statements.length}...`);

    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql })
    });

    const data = await res.json();
    if (!data.success) {
      console.error(`❌ Statement ${i + 1} failed:`, data.errors);
    } else {
      console.log(`✅ Statement ${i + 1} succeeded.`);
    }
  }

  console.log("🔍 Checking for missing columns on products table...");
  const infoRes = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbId}/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ sql: 'PRAGMA table_info(products)' })
  });
  const infoData = await infoRes.json();
  const existingCols = new Set((infoData.result?.[0]?.results || []).map(c => c.name));
  const missingCols = [
    ['matter', 'TEXT'],
    ['tag', 'TEXT'],
    ['video_url', 'TEXT'],
    ['recipe_json', 'TEXT']
  ].filter(([col]) => !existingCols.has(col));

  for (const [col, colType] of missingCols) {
    console.log(`➕ Adding missing column products.${col}...`);
    const alterRes = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql: `ALTER TABLE products ADD COLUMN ${col} ${colType}` })
    });
    const alterData = await alterRes.json();
    if (!alterData.success) {
      console.error(`❌ Failed to add column ${col}:`, alterData.errors);
    } else {
      console.log(`✅ Added column products.${col}.`);
    }
  }

  console.log("🎉 Cloudflare D1 schema initialization completed!");
}

initSchema().catch(console.error);
