import { getD1Binding, fallbackDb } from './d1';
import { Product, Order, DeliveryArea, GlobalDeliveryPricingConfig, CustomerNotificationLog, AnalyticsSummary, USD_TO_INR, UserAccount, RewardConfig } from '../types';
import { getStatusNotificationMessage } from './notifications';
import { DEFAULT_REWARD_CONFIG, normalizePhone, hashPassword, verifyPassword, computeRewardForOrder } from './userAuth';

function normalizeInstagramUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('@')) {
    return `https://www.instagram.com/${trimmed.slice(1).replace(/^\/+/, '')}`;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^instagram\.com\//i.test(trimmed) || /^www\.instagram\.com\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return `https://www.instagram.com/${trimmed.replace(/^\/+/, '')}`;
}

export class D1DataService {
  private productsSchemaPromise: Promise<void> | null = null;
  private loyaltySchemaPromise: Promise<void> | null = null;
  private storeSettingsSchemaPromise: Promise<void> | null = null;

  private async ensureLoyaltySchema(d1: NonNullable<ReturnType<typeof getD1Binding>>): Promise<void> {
    if (!this.loyaltySchemaPromise) {
      this.loyaltySchemaPromise = (async () => {
        try {
          await d1.prepare(
            `CREATE TABLE IF NOT EXISTS users (
               id TEXT PRIMARY KEY,
               phone TEXT UNIQUE NOT NULL,
               password_hash TEXT NOT NULL,
               name TEXT,
               address TEXT,
               order_count INTEGER NOT NULL DEFAULT 0,
               created_at TEXT NOT NULL,
               updated_at TEXT NOT NULL
             )`
          ).run();

          await d1.prepare(
            `CREATE TABLE IF NOT EXISTS reward_config (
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
             )`
          ).run();

          const { results: rewardCols } = await d1.prepare(`PRAGMA table_info(reward_config)`).all<{ name: string }>();
          const existingRewardCols = new Set(rewardCols.map((c) => c.name));
          const requiredRewardCols: [string, string][] = [
            ['reward_item_id', 'TEXT'],
            ['reward_item_name', 'TEXT'],
            ['reward_item_quantity', 'TEXT'],
            ['reward_item_image', 'TEXT'],
          ];
          for (const [col, colType] of requiredRewardCols) {
            if (!existingRewardCols.has(col)) {
              await d1.prepare(`ALTER TABLE reward_config ADD COLUMN ${col} ${colType}`).run();
            }
          }

          await d1.prepare(
            `INSERT OR IGNORE INTO reward_config (id, enabled, order_interval, title, description, discount_type, discount_value, offer_badge, updated_at)
             VALUES ('global', ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            DEFAULT_REWARD_CONFIG.enabled ? 1 : 0,
            DEFAULT_REWARD_CONFIG.orderInterval,
            DEFAULT_REWARD_CONFIG.title,
            DEFAULT_REWARD_CONFIG.description,
            DEFAULT_REWARD_CONFIG.discountType,
            DEFAULT_REWARD_CONFIG.discountValue,
            DEFAULT_REWARD_CONFIG.offerBadge || '',
            new Date().toISOString()
          ).run();

          const { results: orderCols } = await d1.prepare(`PRAGMA table_info(orders)`).all<{ name: string }>();
          const existingOrderCols = new Set(orderCols.map((c) => c.name));
          const requiredOrderCols: [string, string][] = [
            ['user_id', 'TEXT'],
            ['user_order_number', 'INTEGER'],
            ['reward_applied', 'INTEGER NOT NULL DEFAULT 0'],
            ['reward_title', 'TEXT'],
            ['reward_details', 'TEXT'],
            ['reward_discount_inr', 'REAL NOT NULL DEFAULT 0'],
          ];
          for (const [col, colType] of requiredOrderCols) {
            if (!existingOrderCols.has(col)) {
              await d1.prepare(`ALTER TABLE orders ADD COLUMN ${col} ${colType}`).run();
            }
          }
        } catch (err) {
          this.loyaltySchemaPromise = null;
          throw err;
        }
      })();
    }
    return this.loyaltySchemaPromise;
  }

  private async ensureProductsSchema(d1: NonNullable<ReturnType<typeof getD1Binding>>): Promise<void> {
    if (!this.productsSchemaPromise) {
      this.productsSchemaPromise = (async () => {
        try {
          const { results: cols } = await d1.prepare(`PRAGMA table_info(products)`).all<any>();
          const existingCols = new Set(cols.map((c: any) => c.name));
          const requiredCols: [string, string][] = [
            ['matter', 'TEXT'],
            ['tag', 'TEXT'],
            ['video_url', 'TEXT'],
            ['recipe_json', 'TEXT'],
          ];
          for (const [col, colType] of requiredCols) {
            if (!existingCols.has(col)) {
              await d1.prepare(`ALTER TABLE products ADD COLUMN ${col} ${colType}`).run();
            }
          }

          // Upgrade legacy 5-item seed if D1 has never been populated with the 13-item catalog
          const { results: rows } = await d1.prepare(`SELECT id, matter, tag FROM products`).all<any>();
          const needsSeed = rows.length === 0;
          if (needsSeed) {
            const seedProducts = fallbackDb.getProducts();
            for (const sp of seedProducts) {
              const recipeJson = sp.recipe ? JSON.stringify(sp.recipe) : null;
              const existing = rows.find((r: any) => r.id === sp.id);
              if (existing) {
                await d1.prepare(
                  `UPDATE products SET description = ?, matter = ?, tag = ?, price_per_kg = ?, is_todays_special = ?, category = ?, image = ?, recipe_json = ?, updated_at = ? WHERE id = ?`
                ).bind(
                  sp.description || '',
                  sp.matter || '',
                  sp.tag || '',
                  Number(sp.pricePerKg),
                  sp.isTodaysSpecial ? 1 : 0,
                  sp.category || 'sea-fish',
                  sp.image || '/images/fish.png',
                  recipeJson,
                  sp.updatedAt,
                  sp.id
                ).run();
              } else {
                await d1.prepare(
                  `INSERT INTO products (id, name, description, matter, tag, price_per_kg, stock_kg, is_in_stock, is_todays_special, category, image, video_url, recipe_json, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                ).bind(
                  sp.id,
                  sp.name,
                  sp.description || '',
                  sp.matter || '',
                  sp.tag || '',
                  Number(sp.pricePerKg),
                  Number(sp.stockKg || 0),
                  sp.isInStock !== false ? 1 : 0,
                  sp.isTodaysSpecial ? 1 : 0,
                  sp.category || 'sea-fish',
                  sp.image || '/images/fish.png',
                  sp.videoUrl || '',
                  recipeJson,
                  sp.updatedAt
                ).run();
              }
            }
          }
        } catch (err) {
          this.productsSchemaPromise = null;
          throw err;
        }
      })();
    }
    return this.productsSchemaPromise;
  }

  private mapProductRow(p: any): Product {
    let parsedRecipe = undefined;
    if (p.recipeJson) {
      try {
        parsedRecipe = JSON.parse(p.recipeJson);
      } catch {
        parsedRecipe = undefined;
      }
    }
    return {
      id: p.id,
      name: p.name,
      description: p.description || '',
      matter: p.matter || '',
      tag: p.tag || '',
      pricePerKg: Number(p.pricePerKg),
      stockKg: p.stockKg !== undefined ? Number(p.stockKg) : 0,
      isInStock: Boolean(p.isInStock),
      isTodaysSpecial: Boolean(p.isTodaysSpecial),
      category: p.category || 'sea-fish',
      image: p.image || '/images/fish.png',
      videoUrl: p.videoUrl || '',
      recipe: parsedRecipe,
      updatedAt: p.updatedAt,
    };
  }

  // --- PRODUCTS ---
  async getProducts(): Promise<Product[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getProducts();

    try {
      await this.ensureProductsSchema(d1);
      const { results } = await d1.prepare(
        `SELECT id, name, description, matter, tag, price_per_kg as pricePerKg, stock_kg as stockKg, 
                is_in_stock as isInStock, is_todays_special as isTodaysSpecial, 
                category, image, video_url as videoUrl, recipe_json as recipeJson, updated_at as updatedAt 
         FROM products ORDER BY name ASC`
      ).all<any>();

      return results.map(p => this.mapProductRow(p));
    } catch (err) {
      console.error("[D1 Error] getProducts fallback:", err);
      return fallbackDb.getProducts();
    }
  }

  async addProduct(newProduct: Omit<Product, 'id' | 'updatedAt'>): Promise<Product> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.addProduct(newProduct);

    try {
      await this.ensureProductsSchema(d1);
      const id = `prod-${Date.now().toString(36)}`;
      const updatedAt = new Date().toISOString();
      const recipeJson = newProduct.recipe ? JSON.stringify(newProduct.recipe) : null;

      await d1.prepare(
        `INSERT INTO products (id, name, description, matter, tag, price_per_kg, stock_kg, is_in_stock, is_todays_special, category, image, video_url, recipe_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id,
        newProduct.name,
        newProduct.description || '',
        newProduct.matter || '',
        newProduct.tag || '',
        Number(newProduct.pricePerKg),
        Number(newProduct.stockKg || 0),
        newProduct.isInStock !== false ? 1 : 0,
        newProduct.isTodaysSpecial ? 1 : 0,
        newProduct.category || 'sea-fish',
        newProduct.image || '/images/fish.png',
        newProduct.videoUrl || '',
        recipeJson,
        updatedAt
      ).run();

      return { ...newProduct, id, updatedAt };
    } catch (err) {
      console.error("[D1 Error] addProduct fallback:", err);
      return fallbackDb.addProduct(newProduct);
    }
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateProduct(id, updates);

    try {
      await this.ensureProductsSchema(d1);
      const updatedAt = new Date().toISOString();

      const setClauses: string[] = [];
      const params: any[] = [];

      if (updates.name !== undefined) { setClauses.push('name = ?'); params.push(updates.name); }
      if (updates.description !== undefined) { setClauses.push('description = ?'); params.push(updates.description); }
      if (updates.matter !== undefined) { setClauses.push('matter = ?'); params.push(updates.matter); }
      if (updates.tag !== undefined) { setClauses.push('tag = ?'); params.push(updates.tag); }
      if (updates.pricePerKg !== undefined) { setClauses.push('price_per_kg = ?'); params.push(Number(updates.pricePerKg)); }
      if (updates.stockKg !== undefined) { setClauses.push('stock_kg = ?'); params.push(Number(updates.stockKg)); }
      if (updates.isInStock !== undefined) { setClauses.push('is_in_stock = ?'); params.push(updates.isInStock ? 1 : 0); }
      if (updates.isTodaysSpecial !== undefined) { setClauses.push('is_todays_special = ?'); params.push(updates.isTodaysSpecial ? 1 : 0); }
      if (updates.category !== undefined) { setClauses.push('category = ?'); params.push(updates.category); }
      if (updates.image !== undefined) { setClauses.push('image = ?'); params.push(updates.image); }
      if (updates.videoUrl !== undefined) { setClauses.push('video_url = ?'); params.push(updates.videoUrl); }
      if (updates.recipe !== undefined) { setClauses.push('recipe_json = ?'); params.push(updates.recipe ? JSON.stringify(updates.recipe) : null); }

      setClauses.push('updated_at = ?');
      params.push(updatedAt);
      params.push(id);

      const updatedRow = await d1.prepare(
        `UPDATE products SET ${setClauses.join(', ')} WHERE id = ?
         RETURNING id, name, description, matter, tag, price_per_kg as pricePerKg, stock_kg as stockKg,
                   is_in_stock as isInStock, is_todays_special as isTodaysSpecial,
                   category, image, video_url as videoUrl, recipe_json as recipeJson, updated_at as updatedAt`
      ).bind(...params).first<any>();

      if (!updatedRow) return undefined;
      return this.mapProductRow(updatedRow);
    } catch (err) {
      console.error("[D1 Error] updateProduct fallback:", err);
      return fallbackDb.updateProduct(id, updates);
    }
  }

  async deleteProduct(id: string): Promise<boolean> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.deleteProduct(id);

    try {
      const res = await d1.prepare(`DELETE FROM products WHERE id = ?`).bind(id).run();
      return res.success;
    } catch (err) {
      console.error("[D1 Error] deleteProduct fallback:", err);
      return fallbackDb.deleteProduct(id);
    }
  }

  // --- ORDERS ---
  async getOrders(): Promise<Order[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getOrders();

    try {
      await this.ensureLoyaltySchema(d1);
      const { results } = await d1.prepare(
        `SELECT id, customer_name as customerName, customer_phone as customerPhone,
                items_json as itemsJson, items_total as itemsTotal, delivery_distance_km as deliveryDistanceKm,
                delivery_fee as deliveryFee, grand_total as grandTotal, status, delivery_address as deliveryAddress,
                payment_method as paymentMethod, special_instructions as specialInstructions,
                fulfillment_tier as fulfillmentTier, scheduled_delivery_time as scheduledDeliveryTime,
                user_id as userId, user_order_number as userOrderNumber,
                reward_applied as rewardApplied, reward_title as rewardTitle,
                reward_details as rewardDetails, reward_discount_inr as rewardDiscountInr,
                created_at as createdAt, updated_at as updatedAt
         FROM orders ORDER BY created_at DESC`
      ).all<any>();

      return results.map(row => ({
        ...row,
        rewardApplied: Boolean(row.rewardApplied),
        items: JSON.parse(row.itemsJson || '[]'),
        verificationLogs: [],
        notificationLogs: []
      }));
    } catch (err) {
      console.error("[D1 Error] getOrders fallback:", err);
      return fallbackDb.getOrders();
    }
  }

  async createOrder(orderData: Partial<Order>): Promise<Order> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.createOrder(orderData);

    try {
      await this.ensureLoyaltySchema(d1);
      const id = orderData.id || `ord-${Date.now().toString(36).slice(-6)}`;
      const now = new Date().toISOString();
      const itemsJson = JSON.stringify(orderData.items || []);

      const normPhone = normalizePhone(orderData.customerPhone || '');
      let matchedUser: { id: string; order_count: number; name?: string; address?: string } | null = null;
      if (orderData.userId) {
        matchedUser = await d1
          .prepare(`SELECT id, order_count, name, address FROM users WHERE id = ?`)
          .bind(orderData.userId)
          .first<{ id: string; order_count: number; name?: string; address?: string }>();
      }
      if (!matchedUser && normPhone) {
        matchedUser = await d1
          .prepare(`SELECT id, order_count, name, address FROM users WHERE phone = ?`)
          .bind(normPhone)
          .first<{ id: string; order_count: number; name?: string; address?: string }>();
      }

      let userOrderNumber = orderData.userOrderNumber;
      let rewardApplied = Boolean(orderData.rewardApplied);
      let rewardTitle = orderData.rewardTitle;
      let rewardDetails = orderData.rewardDetails;
      let rewardDiscountInr = orderData.rewardDiscountInr || 0;
      let finalGrandTotal = orderData.grandTotal || 0;

      if (matchedUser) {
        const nextCount = (Number(matchedUser.order_count) || 0) + 1;
        userOrderNumber = nextCount;
        const cfg = await this.getRewardConfig();
        const computed = computeRewardForOrder(nextCount, orderData.itemsTotal || 0, cfg);
        if (!rewardApplied && computed.rewardApplied) {
          rewardApplied = true;
          rewardTitle = computed.rewardTitle;
          rewardDetails = computed.rewardDetails;
          rewardDiscountInr = computed.rewardDiscountInr;
          finalGrandTotal = Math.max(0, finalGrandTotal - computed.rewardDiscountUsd);
        } else if (rewardApplied && !rewardTitle) {
          rewardTitle = cfg.title;
          rewardDetails = cfg.description;
        }

        await d1
          .prepare(
            `UPDATE users SET order_count = ?, name = COALESCE(NULLIF(name, ''), ?), address = COALESCE(NULLIF(address, ''), ?), updated_at = ? WHERE id = ?`
          )
          .bind(nextCount, orderData.customerName || '', orderData.deliveryAddress || '', now, matchedUser.id)
          .run();
      }

      await d1.prepare(
        `INSERT INTO orders 
         (id, customer_name, customer_phone, items_json, items_total, delivery_distance_km, delivery_fee, grand_total, status, delivery_address, payment_method, special_instructions, fulfillment_tier, scheduled_delivery_time, user_id, user_order_number, reward_applied, reward_title, reward_details, reward_discount_inr, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id,
        orderData.customerName || 'Valued Customer',
        orderData.customerPhone || '',
        itemsJson,
        orderData.itemsTotal || 0,
        orderData.deliveryDistanceKm || 0,
        orderData.deliveryFee || 0,
        finalGrandTotal,
        orderData.status || 'pending_verification',
        orderData.deliveryAddress || '',
        orderData.paymentMethod || 'Cash on Delivery',
        orderData.specialInstructions || '',
        orderData.fulfillmentTier || 'general_order',
        orderData.scheduledDeliveryTime || now,
        matchedUser?.id || orderData.userId || null,
        userOrderNumber ?? null,
        rewardApplied ? 1 : 0,
        rewardTitle || null,
        rewardDetails || null,
        rewardDiscountInr,
        now,
        now
      ).run();

      const createdOrder: Order = {
        id,
        customerName: orderData.customerName || '',
        customerPhone: orderData.customerPhone || '',
        items: orderData.items || [],
        itemsTotal: orderData.itemsTotal || 0,
        deliveryDistanceKm: orderData.deliveryDistanceKm || 0,
        deliveryFee: orderData.deliveryFee || 0,
        grandTotal: finalGrandTotal,
        status: orderData.status || 'pending_verification',
        deliveryAddress: orderData.deliveryAddress || '',
        paymentMethod: orderData.paymentMethod || 'Cash on Delivery',
        specialInstructions: orderData.specialInstructions || '',
        fulfillmentTier: orderData.fulfillmentTier || 'general_order',
        scheduledDeliveryTime: orderData.scheduledDeliveryTime || now,
        userId: matchedUser?.id || orderData.userId,
        userOrderNumber,
        rewardApplied,
        rewardTitle,
        rewardDetails,
        rewardDiscountInr,
        verificationLogs: [],
        notificationLogs: [],
        createdAt: now,
        updatedAt: now
      };

      return createdOrder;
    } catch (err) {
      console.error("[D1 Error] createOrder fallback:", err);
      return fallbackDb.createOrder(orderData);
    }
  }

  async updateOrderStatus(orderId: string, status: Order['status'], customNote?: string): Promise<Order | undefined> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateOrderStatus(orderId, status, customNote);

    try {
      const orderRow = await d1.prepare(`SELECT * FROM orders WHERE id = ?`).bind(orderId).first<any>();
      if (!orderRow) return undefined;

      const updatedAt = new Date().toISOString();
      await d1.prepare(`UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`).bind(status, updatedAt, orderId).run();

      const orders = await this.getOrders();
      return orders.find(o => o.id === orderId);
    } catch (err) {
      console.error("[D1 Error] updateOrderStatus fallback:", err);
      return fallbackDb.updateOrderStatus(orderId, status, customNote);
    }
  }

  async updateOrderDetails(orderId: string, updates: Partial<Order>): Promise<Order | undefined> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateOrderDetails(orderId, updates);

    try {
      const current = await d1.prepare(`SELECT * FROM orders WHERE id = ?`).bind(orderId).first<any>();
      if (!current) return undefined;

      const updatedAt = new Date().toISOString();
      const nextItemsJson = updates.items ? JSON.stringify(updates.items) : current.items_json;
      const nextItemsTotal = updates.itemsTotal !== undefined ? updates.itemsTotal : current.items_total;
      const nextDeliveryFee = updates.deliveryFee !== undefined ? updates.deliveryFee : current.delivery_fee;
      const nextGrandTotal = updates.grandTotal !== undefined ? updates.grandTotal : current.grand_total;
      const nextAddress = updates.deliveryAddress !== undefined ? updates.deliveryAddress : current.delivery_address;
      const nextInstructions = updates.specialInstructions !== undefined ? updates.specialInstructions : current.special_instructions;
      const nextStatus = updates.status !== undefined ? updates.status : current.status;

      await d1.prepare(
        `UPDATE orders SET items_json = ?, items_total = ?, delivery_fee = ?, grand_total = ?, delivery_address = ?, special_instructions = ?, status = ?, updated_at = ? WHERE id = ?`
      ).bind(
        nextItemsJson,
        nextItemsTotal,
        nextDeliveryFee,
        nextGrandTotal,
        nextAddress,
        nextInstructions,
        nextStatus,
        updatedAt,
        orderId
      ).run();

      const orders = await this.getOrders();
      return orders.find(o => o.id === orderId);
    } catch (err) {
      console.error("[D1 Error] updateOrderDetails fallback:", err);
      return fallbackDb.updateOrderDetails(orderId, updates);
    }
  }

  async deleteOrder(orderId: string): Promise<boolean> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.deleteOrder(orderId);

    try {
      const res = await d1.prepare(`DELETE FROM orders WHERE id = ?`).bind(orderId).run();
      return res.success;
    } catch (err) {
      console.error("[D1 Error] deleteOrder fallback:", err);
      return fallbackDb.deleteOrder(orderId);
    }
  }

  // --- DELIVERY AREAS & CONFIG ---
  async getDeliveryAreas(): Promise<DeliveryArea[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getDeliveryAreas();

    try {
      const { results } = await d1.prepare(
        `SELECT id, name, distance_km as distanceKm, fee, per_km_rate as perKmRate, is_base_zone as isBaseZone
         FROM delivery_areas ORDER BY distance_km ASC`
      ).all<any>();
      return results.map(r => ({ ...r, isBaseZone: Boolean(r.isBaseZone) }));
    } catch (err) {
      return fallbackDb.getDeliveryAreas();
    }
  }

  async addDeliveryArea(areaData: { name: string; distanceKm: number; fee?: number; perKmRate?: number; isBaseZone?: boolean }): Promise<DeliveryArea> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.addDeliveryArea(areaData);

    try {
      const config = await this.getPricingConfig();
      const distance = Number(areaData.distanceKm);
      const fee = areaData.fee !== undefined ? Number(areaData.fee) : Math.round(distance * config.perKmFee);
      const perKmRate = areaData.perKmRate || config.perKmFee;
      const isBaseZone = Boolean(areaData.isBaseZone);
      const id = `zone-${Date.now().toString(36)}`;

      await d1.prepare(
        `INSERT INTO delivery_areas (id, name, distance_km, fee, per_km_rate, is_base_zone)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(id, areaData.name, distance, fee, perKmRate, isBaseZone ? 1 : 0).run();

      fallbackDb.addDeliveryArea({ name: areaData.name, distanceKm: distance, fee, perKmRate, isBaseZone });

      return { id, name: areaData.name, distanceKm: distance, fee, perKmRate, isBaseZone };
    } catch (err) {
      console.error("[D1 Error] addDeliveryArea fallback:", err);
      return fallbackDb.addDeliveryArea(areaData);
    }
  }

  async updateDeliveryArea(id: string, updates: Partial<DeliveryArea>): Promise<DeliveryArea | undefined> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateDeliveryArea(id, updates);

    try {
      const current = await d1.prepare(`SELECT * FROM delivery_areas WHERE id = ?`).bind(id).first<any>();
      if (!current) return undefined;

      const config = await this.getPricingConfig();
      const distanceKm = updates.distanceKm !== undefined ? Number(updates.distanceKm) : current.distance_km;
      let fee = updates.fee !== undefined ? Number(updates.fee) : current.fee;
      if (updates.distanceKm !== undefined && updates.fee === undefined && !current.is_base_zone) {
        fee = Math.round(distanceKm * config.perKmFee);
      }
      const name = updates.name !== undefined ? updates.name : current.name;
      const perKmRate = updates.perKmRate !== undefined ? Number(updates.perKmRate) : current.per_km_rate;
      const isBaseZone = updates.isBaseZone !== undefined ? (updates.isBaseZone ? 1 : 0) : current.is_base_zone;

      await d1.prepare(
        `UPDATE delivery_areas SET name = ?, distance_km = ?, fee = ?, per_km_rate = ?, is_base_zone = ? WHERE id = ?`
      ).bind(name, distanceKm, fee, perKmRate, isBaseZone, id).run();

      fallbackDb.updateDeliveryArea(id, updates);

      return { id, name, distanceKm, fee, perKmRate, isBaseZone: Boolean(isBaseZone) };
    } catch (err) {
      console.error("[D1 Error] updateDeliveryArea fallback:", err);
      return fallbackDb.updateDeliveryArea(id, updates);
    }
  }

  async deleteDeliveryArea(id: string): Promise<boolean> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.deleteDeliveryArea(id);

    try {
      const res = await d1.prepare(`DELETE FROM delivery_areas WHERE id = ?`).bind(id).run();
      fallbackDb.deleteDeliveryArea(id);
      return res.success;
    } catch (err) {
      console.error("[D1 Error] deleteDeliveryArea fallback:", err);
      return fallbackDb.deleteDeliveryArea(id);
    }
  }

  async getPricingConfig(): Promise<GlobalDeliveryPricingConfig> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getPricingConfig();

    try {
      const cfg = await d1.prepare(
        `SELECT port_name as portName, base_km as baseKm, base_fee as baseFee, per_km_fee as perKmFee,
                minimum_order_value_free_delivery as minimumOrderValueFreeDelivery, weight_slab_kg as weightSlabKg,
                cutting_fee_per_slab as cuttingFeePerSlab, packaging_ice_fee_per_slab as packagingIceFeePerSlab,
                packaging_normal_fee_per_slab as packagingNormalFeePerSlab
         FROM pricing_config WHERE id = 'global'`
      ).first<any>();
      return cfg || fallbackDb.getPricingConfig();
    } catch (err) {
      return fallbackDb.getPricingConfig();
    }
  }

  async updatePricingConfig(config: Partial<GlobalDeliveryPricingConfig>): Promise<GlobalDeliveryPricingConfig> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updatePricingConfig(config);

    try {
      const current = await this.getPricingConfig();
      const updated: GlobalDeliveryPricingConfig = { ...current, ...config };

      await d1.prepare(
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
           packaging_normal_fee_per_slab = excluded.packaging_normal_fee_per_slab`
      ).bind(
        updated.portName,
        updated.baseKm,
        updated.baseFee,
        updated.perKmFee,
        updated.minimumOrderValueFreeDelivery,
        updated.weightSlabKg,
        updated.cuttingFeePerSlab,
        updated.packagingIceFeePerSlab,
        updated.packagingNormalFeePerSlab
      ).run();

      const areas = await this.getDeliveryAreas();
      for (const area of areas) {
        if (!area.isBaseZone && area.distanceKm > 0) {
          const calculatedFee = updated.baseFee > 0
            ? Math.max(updated.baseFee, Math.round(area.distanceKm * updated.perKmFee))
            : Math.round(area.distanceKm * updated.perKmFee);

          await d1.prepare(
            `UPDATE delivery_areas SET fee = ?, per_km_rate = ? WHERE id = ?`
          ).bind(calculatedFee, updated.perKmFee, area.id).run();
        }
      }

      fallbackDb.updatePricingConfig(config);
      return updated;
    } catch (err) {
      console.error("[D1 Error] updatePricingConfig fallback:", err);
      return fallbackDb.updatePricingConfig(config);
    }
  }

  // --- NOTIFICATION LOGS ---
  async getNotificationLogs(): Promise<CustomerNotificationLog[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getNotificationLogs();

    try {
      const { results } = await d1.prepare(
        `SELECT id, order_id as orderId, customer_name as customerName, customer_phone as customerPhone,
                status, message, sent_at as sentAt, channel
         FROM notification_logs ORDER BY sent_at DESC`
      ).all<any>();

      return results;
    } catch (err) {
      console.error("[D1 Error] getNotificationLogs fallback:", err);
      return fallbackDb.getNotificationLogs();
    }
  }

  async addNotificationLog(logEntry: CustomerNotificationLog): Promise<CustomerNotificationLog> {
    const d1 = getD1Binding();
    fallbackDb.getNotificationLogs().unshift(logEntry);

    if (!d1) return logEntry;

    try {
      await d1.prepare(
        `INSERT INTO notification_logs (id, order_id, customer_name, customer_phone, status, message, sent_at, channel)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        logEntry.id,
        logEntry.orderId,
        logEntry.customerName,
        logEntry.customerPhone,
        logEntry.status,
        logEntry.message,
        logEntry.sentAt,
        logEntry.channel || 'WhatsApp'
      ).run();
    } catch (err) {
      console.error("[D1 Error] addNotificationLog fallback:", err);
    }

    return logEntry;
  }

  // --- REWARD CONFIGURATION ---
  async getRewardConfig(): Promise<RewardConfig> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getRewardConfig();

    try {
      await this.ensureLoyaltySchema(d1);
      const row = await d1
        .prepare(
          `SELECT enabled, order_interval as orderInterval, title, description,
                  discount_type as discountType, discount_value as discountValue,
                  reward_item_id as rewardItemId, reward_item_name as rewardItemName,
                  reward_item_quantity as rewardItemQuantity, reward_item_image as rewardItemImage,
                  offer_badge as offerBadge, updated_at as updatedAt
           FROM reward_config WHERE id = 'global'`
        )
        .first<{
          enabled: number | boolean;
          orderInterval: number;
          title: string;
          description: string;
          discountType: RewardConfig['discountType'];
          discountValue: number;
          rewardItemId?: string;
          rewardItemName?: string;
          rewardItemQuantity?: string;
          rewardItemImage?: string;
          offerBadge?: string;
          updatedAt?: string;
        }>();
      if (!row) return fallbackDb.getRewardConfig();
      return {
        ...row,
        enabled: Boolean(row.enabled),
        rewardItemId: row.rewardItemId || '',
        rewardItemName: row.rewardItemName || '',
        rewardItemQuantity: row.rewardItemQuantity || '',
        rewardItemImage: row.rewardItemImage || '',
        offerBadge: row.offerBadge || '',
      };
    } catch (err) {
      console.error("[D1 Error] getRewardConfig fallback:", err);
      return fallbackDb.getRewardConfig();
    }
  }

  private async ensureStoreSettingsSchema(d1: NonNullable<ReturnType<typeof getD1Binding>>): Promise<void> {
    if (!this.storeSettingsSchemaPromise) {
      this.storeSettingsSchemaPromise = (async () => {
        try {
          await d1.prepare(
            `CREATE TABLE IF NOT EXISTS store_settings (
               key TEXT PRIMARY KEY,
               value TEXT NOT NULL,
               updated_at TEXT NOT NULL
             )`
          ).run();
          await d1
            .prepare(
              `INSERT OR IGNORE INTO store_settings (key, value, updated_at)
               VALUES ('instagram_url', ?, ?)`
            )
            .bind('https://www.instagram.com/bellaciaoseafoods/', new Date().toISOString())
            .run();
        } catch (err) {
          this.storeSettingsSchemaPromise = null;
          throw err;
        }
      })();
    }
    return this.storeSettingsSchemaPromise;
  }

  async getStoreSettings(): Promise<{ instagramUrl: string }> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getStoreSettings();
    try {
      await this.ensureStoreSettingsSchema(d1);
      const row = await d1
        .prepare(`SELECT value FROM store_settings WHERE key = 'instagram_url'`)
        .first<{ value: string }>();
      return { instagramUrl: row?.value || '' };
    } catch (err) {
      console.error("[D1 Error] getStoreSettings fallback:", err);
      return fallbackDb.getStoreSettings();
    }
  }

  async updateStoreSettings(updates: { instagramUrl?: string }): Promise<{ instagramUrl: string }> {
    const normalized = normalizeInstagramUrl(updates.instagramUrl);
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateStoreSettings({ instagramUrl: normalized });
    try {
      await this.ensureStoreSettingsSchema(d1);
      const now = new Date().toISOString();
      await d1
        .prepare(
          `INSERT INTO store_settings (key, value, updated_at)
           VALUES ('instagram_url', ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             value = excluded.value,
             updated_at = excluded.updated_at`
        )
        .bind(normalized, now)
        .run();
      fallbackDb.updateStoreSettings({ instagramUrl: normalized });
      return { instagramUrl: normalized };
    } catch (err) {
      console.error("[D1 Error] updateStoreSettings fallback:", err);
      return fallbackDb.updateStoreSettings({ instagramUrl: normalized });
    }
  }

  async updateRewardConfig(updates: Partial<RewardConfig>): Promise<RewardConfig> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.updateRewardConfig(updates);

    try {
      await this.ensureLoyaltySchema(d1);
      const current = await this.getRewardConfig();
      const updated: RewardConfig = {
        ...current,
        ...updates,
        orderInterval: Math.max(1, Number(updates.orderInterval ?? current.orderInterval) || 5),
        discountValue: Math.max(0, Number(updates.discountValue ?? current.discountValue) || 0),
        updatedAt: new Date().toISOString(),
      };
      await d1
        .prepare(
          `INSERT INTO reward_config (id, enabled, order_interval, title, description, discount_type, discount_value, reward_item_id, reward_item_name, reward_item_quantity, reward_item_image, offer_badge, updated_at)
           VALUES ('global', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             enabled = excluded.enabled,
             order_interval = excluded.order_interval,
             title = excluded.title,
             description = excluded.description,
             discount_type = excluded.discount_type,
             discount_value = excluded.discount_value,
             reward_item_id = excluded.reward_item_id,
             reward_item_name = excluded.reward_item_name,
             reward_item_quantity = excluded.reward_item_quantity,
             reward_item_image = excluded.reward_item_image,
             offer_badge = excluded.offer_badge,
             updated_at = excluded.updated_at`
        )
        .bind(
          updated.enabled ? 1 : 0,
          updated.orderInterval,
          updated.title,
          updated.description,
          updated.discountType,
          updated.discountValue,
          updated.rewardItemId || '',
          updated.rewardItemName || '',
          updated.rewardItemQuantity || '',
          updated.rewardItemImage || '',
          updated.offerBadge || '',
          updated.updatedAt
        )
        .run();
      if (typeof fallbackDb.updateRewardConfig === 'function') {
        fallbackDb.updateRewardConfig(updated);
      }
      return updated;
    } catch (err) {
      console.error("[D1 Error] updateRewardConfig fallback:", err);
      return fallbackDb.updateRewardConfig(updates);
    }
  }

  // --- USER AUTHENTICATION (PHONE + PASSWORD) ---
  async registerUser(phone: string, password: string, name?: string, address?: string): Promise<{ user?: UserAccount; error?: string }> {
    const normPhone = normalizePhone(phone);
    if (normPhone.length < 10) return { error: 'Please enter a valid 10-digit phone number.' };
    if (password.length < 4) return { error: 'Password must be at least 4 characters.' };

    const d1 = getD1Binding();
    if (!d1) return fallbackDb.registerUser(normPhone, password, name, address);

    try {
      await this.ensureLoyaltySchema(d1);
      const existing = await d1.prepare(`SELECT id FROM users WHERE phone = ?`).bind(normPhone).first<{ id: string }>();
      if (existing) {
        return { error: 'An account with this phone number already exists. Please sign in.' };
      }

      const id = `usr-${Date.now().toString(36)}`;
      const now = new Date().toISOString();
      const passwordHash = hashPassword(password);
      const savedAddress = address?.trim() || 'Others / Custom Area';
      await d1
        .prepare(
          `INSERT INTO users (id, phone, password_hash, name, address, order_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?)`
        )
        .bind(id, normPhone, passwordHash, name?.trim() || '', savedAddress, now, now)
        .run();

      return {
        user: {
          id,
          phone: normPhone,
          name: name?.trim() || '',
          address: savedAddress,
          orderCount: 0,
          createdAt: now,
        },
      };
    } catch (err) {
      console.error("[D1 Error] registerUser fallback:", err);
      return fallbackDb.registerUser(normPhone, password, name, address);
    }
  }

  async loginUser(phone: string, password: string, address?: string): Promise<{ user?: UserAccount; error?: string }> {
    const normPhone = normalizePhone(phone);
    if (normPhone.length < 10 || !password) return { error: 'Please enter phone number and password.' };

    const d1 = getD1Binding();
    if (!d1) return fallbackDb.loginUser(normPhone, password, address);

    try {
      await this.ensureLoyaltySchema(d1);
      const row = await d1
        .prepare(
          `SELECT id, phone, password_hash as passwordHash, name, address, order_count as orderCount, created_at as createdAt
           FROM users WHERE phone = ?`
        )
        .bind(normPhone)
        .first<UserAccount & { passwordHash: string }>();

      if (!row || !verifyPassword(password, row.passwordHash)) {
        return { error: 'Invalid phone number or password.' };
      }

      const nextAddress =
        address !== undefined
          ? address.trim() || 'Others / Custom Area'
          : row.address && row.address.trim().length > 0
          ? row.address.trim()
          : 'Others / Custom Area';

      if (nextAddress !== (row.address || '')) {
        await d1
          .prepare(`UPDATE users SET address = ?, updated_at = ? WHERE id = ?`)
          .bind(nextAddress, new Date().toISOString(), row.id)
          .run();
      }

      return {
        user: {
          id: row.id,
          phone: row.phone,
          name: row.name || '',
          address: nextAddress,
          orderCount: Number(row.orderCount) || 0,
          createdAt: row.createdAt,
        },
      };
    } catch (err) {
      console.error("[D1 Error] loginUser fallback:", err);
      return fallbackDb.loginUser(normPhone, password, address);
    }
  }

  async getUserByIdOrPhone(userId?: string, phone?: string): Promise<UserAccount | undefined> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getUserByIdOrPhone(userId, phone);

    try {
      await this.ensureLoyaltySchema(d1);
      const normPhone = phone ? normalizePhone(phone) : '';
      const row = userId
        ? await d1
            .prepare(`SELECT id, phone, name, address, order_count as orderCount, created_at as createdAt FROM users WHERE id = ?`)
            .bind(userId)
            .first<UserAccount>()
        : normPhone
        ? await d1
            .prepare(`SELECT id, phone, name, address, order_count as orderCount, created_at as createdAt FROM users WHERE phone = ?`)
            .bind(normPhone)
            .first<UserAccount>()
        : null;

      if (!row) return undefined;
      return {
        ...row,
        orderCount: Number(row.orderCount) || 0,
      };
    } catch (err) {
      console.error("[D1 Error] getUserByIdOrPhone fallback:", err);
      return fallbackDb.getUserByIdOrPhone(userId, phone);
    }
  }

  async updateUserProfile(
    userId: string | undefined,
    phone: string | undefined,
    updates: { name?: string; address?: string; newPassword?: string }
  ): Promise<{ user?: UserAccount; error?: string }> {
    const d1 = getD1Binding();
    if (!d1) {
      const updated = fallbackDb.updateUserProfile(userId, { ...updates, phone });
      return updated ? { user: updated } : { error: 'User account not found.' };
    }

    try {
      await this.ensureLoyaltySchema(d1);
      const normPhone = phone ? normalizePhone(phone) : '';
      const existing = userId
        ? await d1
            .prepare(`SELECT id, phone, name, address, order_count as orderCount, created_at as createdAt FROM users WHERE id = ?`)
            .bind(userId)
            .first<UserAccount>()
        : normPhone
        ? await d1
            .prepare(`SELECT id, phone, name, address, order_count as orderCount, created_at as createdAt FROM users WHERE phone = ?`)
            .bind(normPhone)
            .first<UserAccount>()
        : null;

      if (!existing) {
        return { error: 'User account not found.' };
      }

      if (updates.newPassword !== undefined && updates.newPassword.length > 0 && updates.newPassword.length < 4) {
        return { error: 'New password must be at least 4 characters.' };
      }

      const now = new Date().toISOString();
      const nextName = updates.name !== undefined ? updates.name.trim() : existing.name || '';
      const nextAddress =
        updates.address !== undefined ? updates.address.trim() || 'Others / Custom Area' : existing.address || 'Others / Custom Area';

      if (updates.newPassword && updates.newPassword.length >= 4) {
        const nextHash = hashPassword(updates.newPassword);
        await d1
          .prepare(`UPDATE users SET name = ?, address = ?, password_hash = ?, updated_at = ? WHERE id = ?`)
          .bind(nextName, nextAddress, nextHash, now, existing.id)
          .run();
      } else {
        await d1
          .prepare(`UPDATE users SET name = ?, address = ?, updated_at = ? WHERE id = ?`)
          .bind(nextName, nextAddress, now, existing.id)
          .run();
      }

      return {
        user: {
          id: existing.id,
          phone: existing.phone,
          name: nextName,
          address: nextAddress,
          orderCount: Number(existing.orderCount) || 0,
          createdAt: existing.createdAt,
        },
      };
    } catch (err) {
      console.error("[D1 Error] updateUserProfile fallback:", err);
      const updated = fallbackDb.updateUserProfile(userId, { ...updates, phone });
      return updated ? { user: updated } : { error: 'Failed to update profile.' };
    }
  }

  async getAllUsers(): Promise<UserAccount[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getAllUsers();

    try {
      await this.ensureLoyaltySchema(d1);
      const { results: userRows } = await d1
        .prepare(
          `SELECT id, phone, name, address, order_count as orderCount, created_at as createdAt
           FROM users ORDER BY order_count DESC, created_at DESC`
        )
        .all<{
          id: string;
          phone: string;
          name?: string | null;
          address?: string | null;
          orderCount: number;
          createdAt: string;
        }>();

      const { results: orderRows } = await d1
        .prepare(
          `SELECT id, user_id as userId, customer_name as customerName, customer_phone as customerPhone,
                  delivery_address as deliveryAddress, status, created_at as createdAt
           FROM orders ORDER BY created_at DESC`
        )
        .all<{
          id: string;
          userId?: string | null;
          customerName?: string | null;
          customerPhone?: string | null;
          deliveryAddress?: string | null;
          status?: string | null;
          createdAt: string;
        }>();

      return userRows
        .map((u) => {
          const normPhone = normalizePhone(u.phone || '');
          const matchingOrders = orderRows.filter(
            (o) =>
              (o.userId && o.userId === u.id) ||
              (o.customerPhone && normalizePhone(o.customerPhone) === normPhone)
          );
          const deliveredOrdersCount = matchingOrders.filter((o) => {
            const st = (o.status || '').trim().toLowerCase();
            return st === 'delivered' || st === 'completed';
          }).length;
          const latestOrder = matchingOrders[0];
          return {
            id: u.id,
            phone: u.phone,
            name: (u.name && u.name.trim()) || (latestOrder?.customerName && latestOrder.customerName.trim()) || '',
            address:
              (u.address && u.address.trim()) ||
              (latestOrder?.deliveryAddress && latestOrder.deliveryAddress.trim()) ||
              'Others / Custom Area',
            orderCount: deliveredOrdersCount,
            createdAt: u.createdAt,
            lastOrderAt: latestOrder?.createdAt,
          };
        })
        .sort((a, b) => b.orderCount - a.orderCount || b.createdAt.localeCompare(a.createdAt));
    } catch (err) {
      console.error("[D1 Error] getAllUsers fallback:", err);
      return fallbackDb.getAllUsers();
    }
  }

  // --- ANALYTICS SUMMARY ---
  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getAnalyticsSummary();

    try {
      const orders = await this.getOrders();
      const products = await this.getProducts();

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfToday.getDate() - 7);
      const startOfMonth = new Date(startOfToday);
      startOfMonth.setDate(startOfToday.getDate() - 30);

      let todaysOrdersCount = 0;
      let weeklyOrdersCount = 0;
      let monthlyOrdersCount = 0;

      let todaysSalesUSD = 0;
      let weeklySalesUSD = 0;
      let monthlySalesUSD = 0;
      let totalSalesUSD = 0;

      let todaysRevenueUSD = 0;
      let weeklyRevenueUSD = 0;
      let monthlyRevenueUSD = 0;
      let totalRevenueUSD = 0;

      orders.forEach(o => {
        const createdAt = o.createdAt || new Date().toISOString();
        const orderDate = new Date(createdAt);
        const isToday = orderDate >= startOfToday;
        const isWeek = orderDate >= startOfWeek;
        const isMonth = orderDate >= startOfMonth;
        const grandTotal = typeof o.grandTotal === 'number' ? o.grandTotal : 0;
        const isCancelled = o.status === 'cancelled';
        const isDelivered = o.status === 'delivered';

        if (!isCancelled) {
          totalSalesUSD += grandTotal;

          if (isToday) {
            todaysOrdersCount += 1;
            todaysSalesUSD += grandTotal;
          }
          if (isWeek) {
            weeklyOrdersCount += 1;
            weeklySalesUSD += grandTotal;
          }
          if (isMonth) {
            monthlyOrdersCount += 1;
            monthlySalesUSD += grandTotal;
          }
        }

        if (isDelivered) {
          totalRevenueUSD += grandTotal;
          if (isToday) todaysRevenueUSD += grandTotal;
          if (isWeek) weeklyRevenueUSD += grandTotal;
          if (isMonth) monthlyRevenueUSD += grandTotal;
        }
      });

      const dailyRevenueChart: { day: string; revenue: number; sales: number; orders: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const dayStart = new Date(startOfToday);
        dayStart.setDate(startOfToday.getDate() - i);
        const dayEnd = new Date(dayStart);
        dayEnd.setDate(dayStart.getDate() + 1);

        const dayLabel = dayStart.toLocaleDateString('en-US', { weekday: 'short' });

        const dayOrders = orders.filter(o => {
          const d = new Date(o.createdAt || '');
          return d >= dayStart && d < dayEnd && o.status !== 'cancelled';
        });
        const daySalesUSD = dayOrders.reduce((sum, o) => sum + (typeof o.grandTotal === 'number' ? o.grandTotal : 0), 0);

        const dayDeliveredOrders = dayOrders.filter(o => o.status === 'delivered');
        const dayRevUSD = dayDeliveredOrders.reduce((sum, o) => sum + (typeof o.grandTotal === 'number' ? o.grandTotal : 0), 0);

        dailyRevenueChart.push({
          day: dayLabel,
          revenue: Math.round(dayRevUSD * USD_TO_INR),
          sales: Math.round(daySalesUSD * USD_TO_INR),
          orders: dayOrders.length,
        });
      }

      return {
        todaysOrdersCount,
        weeklyOrdersCount,
        monthlyOrdersCount,
        todaysSalesINR: Math.round(todaysSalesUSD * USD_TO_INR),
        weeklySalesINR: Math.round(weeklySalesUSD * USD_TO_INR),
        monthlySalesINR: Math.round(monthlySalesUSD * USD_TO_INR),
        totalSalesINR: Math.round(totalSalesUSD * USD_TO_INR),
        todaysRevenueINR: Math.round(todaysRevenueUSD * USD_TO_INR),
        weeklyRevenueINR: Math.round(weeklyRevenueUSD * USD_TO_INR),
        monthlyRevenueINR: Math.round(monthlyRevenueUSD * USD_TO_INR),
        totalRevenueINR: Math.round(totalRevenueUSD * USD_TO_INR),
        totalOrdersCount: orders.filter(o => o.status !== 'cancelled').length,
        activeProductsCount: products.filter(p => p.isInStock).length,
        todaysSpecialCount: products.filter(p => p.isTodaysSpecial).length,
        outOfStockCount: products.filter(p => !p.isInStock).length,
        dailyRevenueChart,
      };
    } catch (err) {
      return fallbackDb.getAnalyticsSummary();
    }
  }
}

export const d1DbService = new D1DataService();
