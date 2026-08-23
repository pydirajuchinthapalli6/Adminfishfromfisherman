/**
 * MongoDB to Cloudflare D1 / API Migration & Seeding Script
 * Usage: node scripts/migrate-mongo-to-cloudflare.js
 */

const fs = require('fs');
const path = require('path');

// Read .env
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
const mongoUri = process.env.MONGODB_URI;

if (!accountId || !apiToken || !dbId) {
  console.error("❌ Missing Cloudflare environment variables in .env");
  process.exit(1);
}

async function executeD1Query(sql, params = []) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbId}/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ sql, params })
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(`D1 Error: ${JSON.stringify(data.errors)}`);
  }
  return data.result?.[0]?.results || [];
}

// Initial Seed Data for fallback/initial seed
const initialProducts = [
  {
    id: "prod-tuna",
    name: "Fresh Yellowfin Tuna",
    description: "Caught daily in the deep waters of the Bay of Bengal. Rich in flavor, perfect for steaks or sashimi.",
    pricePerKg: 24.5,
    stockKg: 45,
    isInStock: true,
    isTodaysSpecial: true,
    category: 'fish',
    image: "/images/tuna.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-salmon",
    name: "Atlantic Salmon Fillet",
    description: "Sashimi-grade, skin-on fresh salmon fillet. High omega-3 content for a healthy meal.",
    pricePerKg: 19.99,
    stockKg: 30,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'special',
    image: "/images/salmon.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-snapper",
    name: "Red Snapper",
    description: "Whole red snapper. Sweet, mild flavor with firm texture. Great for grilling or curry.",
    pricePerKg: 14.5,
    stockKg: 20,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'fish',
    image: "/images/snapper.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-prawns",
    name: "Jumbo Tiger Prawns",
    description: "Freshly harvested prawns, sweet and crunchy. Ideal for butter garlic or Vizag-style masala.",
    pricePerKg: 28.0,
    stockKg: 15,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'prawns',
    image: "/images/prawns.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-cod",
    name: "Pacific Cod Fillet",
    description: "Flaky white fish with a mild, clean flavor profile. Sourced sustainably, perfect for frying.",
    pricePerKg: 16.5,
    stockKg: 25,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'fish',
    image: "/images/cod.png",
    updatedAt: new Date().toISOString(),
  },
];

const initialDeliveryAreas = [
  { id: 'zone-0', name: 'Jaalari Peta / Waltair Depot (Base)', distanceKm: 0, fee: 0, perKmRate: 0, isBaseZone: true },
  { id: 'zone-1', name: "Lawson's Bay Colony", distanceKm: 2, fee: 20, perKmRate: 10 },
  { id: 'zone-2', name: 'Pedda Waltair / AU Campus', distanceKm: 2.5, fee: 25, perKmRate: 10 },
  { id: 'zone-3', name: 'Beach Road / Pandurangapuram', distanceKm: 3, fee: 30, perKmRate: 10 },
  { id: 'zone-4', name: 'Siripuram', distanceKm: 3.5, fee: 35, perKmRate: 10 },
  { id: 'zone-5', name: 'RK Beach / Park Hotel Area', distanceKm: 3.5, fee: 35, perKmRate: 10 },
  { id: 'zone-6', name: 'MVP Colony', distanceKm: 4, fee: 40, perKmRate: 10 },
  { id: 'zone-7', name: 'Maharanipeta (KGH Area)', distanceKm: 4.5, fee: 45, perKmRate: 10 },
  { id: 'zone-8', name: 'CBM Compound', distanceKm: 4.5, fee: 45, perKmRate: 10 },
  { id: 'zone-9', name: 'Jagadamba Junction', distanceKm: 5, fee: 50, perKmRate: 10 },
  { id: 'zone-10', name: 'Dwaraka Nagar (RTC Complex)', distanceKm: 5.5, fee: 55, perKmRate: 10 },
  { id: 'zone-11', name: 'Seethammadhara', distanceKm: 6, fee: 60, perKmRate: 10 },
  { id: 'zone-12', name: 'Maddilapalem', distanceKm: 6, fee: 60, perKmRate: 10 },
  { id: 'zone-13', name: 'Isukathota', distanceKm: 6.5, fee: 65, perKmRate: 10 },
  { id: 'zone-14', name: 'Old Town / One Town', distanceKm: 7, fee: 70, perKmRate: 10 },
  { id: 'zone-15', name: 'Akkayyapalem', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-16', name: 'Dondaparthy / Railway Station', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-17', name: 'Hanumanthawaka Junction', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-18', name: 'Arilova / Health City', distanceKm: 9, fee: 90, perKmRate: 10 },
  { id: 'zone-19', name: 'Yendada', distanceKm: 10, fee: 100, perKmRate: 10 },
  { id: 'zone-20', name: 'Rushikonda / IT Hill', distanceKm: 12, fee: 120, perKmRate: 10 },
  { id: 'zone-21', name: 'NAD Junction', distanceKm: 12, fee: 120, perKmRate: 10 },
  { id: 'zone-22', name: 'Gopalapatnam', distanceKm: 14, fee: 140, perKmRate: 10 },
  { id: 'zone-23', name: 'Madhurawada', distanceKm: 14, fee: 140, perKmRate: 10 },
  { id: 'zone-24', name: 'Simhachalam', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-25', name: 'Kommadi Junction', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-26', name: 'Gajuwaka / BHPV', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-27', name: 'Pendurthi', distanceKm: 19, fee: 190, perKmRate: 10 },
  { id: 'zone-28', name: 'Kurmannapalem / Steel Plant', distanceKm: 22, fee: 220, perKmRate: 10 },
  { id: 'zone-29', name: 'Duvvada Area', distanceKm: 24, fee: 240, perKmRate: 10 },
  { id: 'zone-30', name: 'Bheemunipatnam (Bheemili)', distanceKm: 26, fee: 260, perKmRate: 10 },
  { id: 'zone-31', name: 'Anakapalle', distanceKm: 40, fee: 400, perKmRate: 10 },
];

const initialPricingConfig = {
  portName: "Jaalari Peta, Visakhapatnam",
  baseKm: 1,
  baseFee: 0,
  perKmFee: 10,
  minimumOrderValueFreeDelivery: 1500,
  weightSlabKg: 2,
  cuttingFeePerSlab: 20,
  packagingIceFeePerSlab: 40,
  packagingNormalFeePerSlab: 20,
};

const initialOrders = [
  {
    id: "ord-vzg801",
    customerName: "Ramesh Varma",
    customerPhone: "+91 98480 12345",
    items: [
      { productId: "prod-tuna", productName: "Fresh Yellowfin Tuna", quantityKg: 2, pricePerKg: 24.5, processingType: "cut", packagingType: "ice" },
      { productId: "prod-prawns", productName: "Jumbo Tiger Prawns", quantityKg: 1, pricePerKg: 28.0, processingType: "whole", packagingType: "ice" },
    ],
    itemsTotal: 77.0,
    deliveryDistanceKm: 6,
    deliveryFee: 0.94,
    grandTotal: 77.94,
    status: "pending_verification",
    deliveryAddress: "Flat 402, Sea Breeze Apts, MVP Colony, Visakhapatnam",
    paymentMethod: "Cash on Delivery",
    specialInstructions: "Please clean and cut into curry pieces.",
    fulfillmentTier: "fresh_tuna",
    scheduledDeliveryTime: new Date().toISOString(),
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "ord-vzg802",
    customerName: "Priya Rao",
    customerPhone: "+91 91771 98765",
    items: [
      { productId: "prod-salmon", productName: "Atlantic Salmon Fillet", quantityKg: 1.5, pricePerKg: 19.99, processingType: "cut", packagingType: "ice" },
    ],
    itemsTotal: 29.985,
    deliveryDistanceKm: 8,
    deliveryFee: 1.13,
    grandTotal: 31.115,
    status: "accepted",
    deliveryAddress: "Door 12-4-8, Lawsons Bay Colony, Visakhapatnam",
    paymentMethod: "UPI / Online Payment",
    specialInstructions: "Sashimi thin slicing requested.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "ord-vzg803",
    customerName: "Srinivas K.",
    customerPhone: "+91 94401 55443",
    items: [
      { productId: "prod-snapper", productName: "Red Snapper", quantityKg: 3, pricePerKg: 14.5, processingType: "whole", packagingType: "ice" }
    ],
    itemsTotal: 43.5,
    deliveryDistanceKm: 12,
    deliveryFee: 1.51,
    grandTotal: 45.01,
    status: "out_for_delivery",
    deliveryAddress: "Plot 88, Near Steel Plant Gate, Gajuwaka, Visakhapatnam",
    paymentMethod: "Cash on Delivery",
    specialInstructions: "Call upon reaching main gate.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    createdAt: new Date(Date.now() - 10800000).toISOString(),
    updatedAt: new Date(Date.now() - 900000).toISOString(),
  },
  {
    id: "ord-vzg804",
    customerName: "Anitha Devi",
    customerPhone: "+91 98662 33221",
    items: [
      { productId: "prod-cod", productName: "Pacific Cod Fillet", quantityKg: 2, pricePerKg: 16.5, processingType: "cut", packagingType: "ice" }
    ],
    itemsTotal: 33.0,
    deliveryDistanceKm: 5,
    deliveryFee: 0.84,
    grandTotal: 33.84,
    status: "delivered",
    deliveryAddress: "H.No 4-55, Beach Road, Siripuram, Visakhapatnam",
    paymentMethod: "UPI",
    specialInstructions: "Delivered cleanly.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    updatedAt: new Date(Date.now() - 300000).toISOString(),
  }
];

async function runSeedAndMigration() {
  console.log("=================================================");
  console.log("🚀 CLOUDFLARE D1 DATA SEEDING & MIGRATION");
  console.log("=================================================");

  let mongoProducts = [];
  let mongoAreas = [];
  let mongoOrders = [];
  let usedMongo = false;

  if (mongoUri && !mongoUri.includes('<username>')) {
    try {
      console.log("📡 Attempting connection to MongoDB:", mongoUri);
      const { MongoClient } = require('mongodb');
      const client = new MongoClient(mongoUri);
      await client.connect();
      console.log("✅ Successfully connected to MongoDB instance.");

      const db = client.db('fish_fisherman');
      mongoProducts = await db.collection('products').find({}).toArray();
      mongoAreas = await db.collection('deliveryareas').find({}).toArray();
      mongoOrders = await db.collection('orders').find({}).toArray();
      await client.close();
      usedMongo = true;
    } catch (err) {
      console.warn("⚠️ Could not connect to MongoDB:", err.message);
      console.log("ℹ️ Falling back to initial seed data for Cloudflare D1.");
    }
  } else {
    console.log("ℹ️ No active MongoDB URI configured. Using initial seed data for Cloudflare D1.");
  }

  const productsToLoad = usedMongo && mongoProducts.length ? mongoProducts : initialProducts;
  const areasToLoad = usedMongo && mongoAreas.length ? mongoAreas : initialDeliveryAreas;
  const ordersToLoad = usedMongo && mongoOrders.length ? mongoOrders : initialOrders;

  // 1. Seed Pricing Config
  console.log("📦 Seeding pricing_config...");
  await executeD1Query(
    `INSERT INTO pricing_config (id, port_name, base_km, base_fee, per_km_fee, minimum_order_value_free_delivery, weight_slab_kg, cutting_fee_per_slab, packaging_ice_fee_per_slab, packaging_normal_fee_per_slab)
     VALUES ('global', ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       port_name = excluded.port_name,
       base_km = excluded.base_km,
       base_fee = excluded.base_fee,
       per_km_fee = excluded.per_km_fee,
       minimum_order_value_free_delivery = excluded.minimum_order_value_free_delivery,
       weight_slab_kg = excluded.weight_slab_kg,
       cutting_fee_per_slab = excluded.cutting_fee_per_slab,
       packaging_ice_fee_per_slab = excluded.packaging_ice_fee_per_slab,
       packaging_normal_fee_per_slab = excluded.packaging_normal_fee_per_slab`,
    [
      initialPricingConfig.portName,
      initialPricingConfig.baseKm,
      initialPricingConfig.baseFee,
      initialPricingConfig.perKmFee,
      initialPricingConfig.minimumOrderValueFreeDelivery,
      initialPricingConfig.weightSlabKg,
      initialPricingConfig.cuttingFeePerSlab,
      initialPricingConfig.packagingIceFeePerSlab,
      initialPricingConfig.packagingNormalFeePerSlab
    ]
  );

  // 2. Seed Products
  console.log(`📦 Loading ${productsToLoad.length} products into Cloudflare D1...`);
  for (const p of productsToLoad) {
    const id = p.id || (p._id ? p._id.toString() : `prod-${Date.now()}`);
    await executeD1Query(
      `INSERT INTO products (id, name, description, price_per_kg, stock_kg, is_in_stock, is_todays_special, category, image, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         description = excluded.description,
         price_per_kg = excluded.price_per_kg,
         stock_kg = excluded.stock_kg,
         is_in_stock = excluded.is_in_stock,
         is_todays_special = excluded.is_todays_special,
         category = excluded.category,
         image = excluded.image,
         updated_at = excluded.updated_at`,
      [
        id,
        p.name || '',
        p.description || '',
        Number(p.pricePerKg || 0),
        Number(p.stockKg || 0),
        p.isInStock ? 1 : 0,
        p.isTodaysSpecial ? 1 : 0,
        p.category || 'fish',
        p.image || '/images/fish.png',
        p.updatedAt || new Date().toISOString()
      ]
    );
  }

  // 3. Seed Delivery Areas
  console.log(`📍 Loading ${areasToLoad.length} delivery areas into Cloudflare D1...`);
  for (const area of areasToLoad) {
    const id = area.id || (area._id ? area._id.toString() : `zone-${Date.now()}`);
    await executeD1Query(
      `INSERT INTO delivery_areas (id, name, distance_km, fee, per_km_rate, is_base_zone)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         distance_km = excluded.distance_km,
         fee = excluded.fee,
         per_km_rate = excluded.per_km_rate,
         is_base_zone = excluded.is_base_zone`,
      [
        id,
        area.name || '',
        Number(area.distanceKm || 0),
        Number(area.fee || 0),
        Number(area.perKmRate || 10),
        area.isBaseZone ? 1 : 0
      ]
    );
  }

  // 4. Seed Orders
  console.log(`🛒 Loading ${ordersToLoad.length} orders into Cloudflare D1...`);
  for (const o of ordersToLoad) {
    const id = o.id || (o._id ? o._id.toString() : `ord-${Date.now()}`);
    const itemsJson = JSON.stringify(o.items || []);
    await executeD1Query(
      `INSERT INTO orders (id, customer_name, customer_phone, items_json, items_total, delivery_distance_km, delivery_fee, grand_total, status, delivery_address, payment_method, special_instructions, fulfillment_tier, scheduled_delivery_time, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         customer_name = excluded.customer_name,
         customer_phone = excluded.customer_phone,
         items_json = excluded.items_json,
         items_total = excluded.items_total,
         delivery_distance_km = excluded.delivery_distance_km,
         delivery_fee = excluded.delivery_fee,
         grand_total = excluded.grand_total,
         status = excluded.status,
         delivery_address = excluded.delivery_address,
         payment_method = excluded.payment_method,
         special_instructions = excluded.special_instructions,
         fulfillment_tier = excluded.fulfillment_tier,
         scheduled_delivery_time = excluded.scheduled_delivery_time,
         created_at = excluded.created_at,
         updated_at = excluded.updated_at`,
      [
        id,
        o.customerName || '',
        o.customerPhone || '',
        itemsJson,
        Number(o.itemsTotal || 0),
        Number(o.deliveryDistanceKm || 0),
        Number(o.deliveryFee || 0),
        Number(o.grandTotal || 0),
        o.status || 'pending_verification',
        o.deliveryAddress || '',
        o.paymentMethod || 'Cash on Delivery',
        o.specialInstructions || '',
        o.fulfillmentTier || 'general_order',
        o.scheduledDeliveryTime || new Date().toISOString(),
        o.createdAt || new Date().toISOString(),
        o.updatedAt || new Date().toISOString()
      ]
    );
  }

  console.log("🎉 Cloudflare D1 Data Seeding & Migration Completed Successfully!");
}

runSeedAndMigration().catch(console.error);
