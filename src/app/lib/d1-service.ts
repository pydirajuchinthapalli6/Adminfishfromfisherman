import { getD1Binding, fallbackDb } from './d1';
import { Product, Order, DeliveryArea, GlobalDeliveryPricingConfig, CustomerNotificationLog, AnalyticsSummary, USD_TO_INR } from '../types';
import { getStatusNotificationMessage } from './notifications';

export class D1DataService {
  // --- PRODUCTS ---
  async getProducts(): Promise<Product[]> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.getProducts();

    try {
      const { results } = await d1.prepare(
        `SELECT id, name, description, price_per_kg as pricePerKg, stock_kg as stockKg, 
                is_in_stock as isInStock, is_todays_special as isTodaysSpecial, 
                category, image, updated_at as updatedAt 
         FROM products ORDER BY name ASC`
      ).all<any>();

      return results.map(p => ({
        ...p,
        isInStock: Boolean(p.isInStock),
        isTodaysSpecial: Boolean(p.isTodaysSpecial)
      }));
    } catch (err) {
      console.error("[D1 Error] getProducts fallback:", err);
      return fallbackDb.getProducts();
    }
  }

  async addProduct(newProduct: Omit<Product, 'id' | 'updatedAt'>): Promise<Product> {
    const d1 = getD1Binding();
    if (!d1) return fallbackDb.addProduct(newProduct);

    try {
      const id = `prod-${Date.now().toString(36)}`;
      const updatedAt = new Date().toISOString();

      if (newProduct.isTodaysSpecial) {
        await d1.prepare(`UPDATE products SET is_todays_special = 0`).run();
      }

      await d1.prepare(
        `INSERT INTO products (id, name, description, price_per_kg, stock_kg, is_in_stock, is_todays_special, category, image, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id,
        newProduct.name,
        newProduct.description || '',
        Number(newProduct.pricePerKg),
        Number(newProduct.stockKg || 0),
        newProduct.isInStock !== false ? 1 : 0,
        newProduct.isTodaysSpecial ? 1 : 0,
        newProduct.category || 'fish',
        newProduct.image || '/images/fish.png',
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
      const current = await d1.prepare(`SELECT * FROM products WHERE id = ?`).bind(id).first<any>();
      if (!current) return undefined;

      const updatedAt = new Date().toISOString();
      if (updates.isTodaysSpecial) {
        await d1.prepare(`UPDATE products SET is_todays_special = 0`).run();
      }

      const updated = {
        name: updates.name !== undefined ? updates.name : current.name,
        description: updates.description !== undefined ? updates.description : current.description,
        pricePerKg: updates.pricePerKg !== undefined ? Number(updates.pricePerKg) : current.price_per_kg,
        stockKg: updates.stockKg !== undefined ? Number(updates.stockKg) : current.stock_kg,
        isInStock: updates.isInStock !== undefined ? (updates.isInStock ? 1 : 0) : current.is_in_stock,
        isTodaysSpecial: updates.isTodaysSpecial !== undefined ? (updates.isTodaysSpecial ? 1 : 0) : current.is_todays_special,
        category: updates.category !== undefined ? updates.category : current.category,
        image: updates.image !== undefined ? updates.image : current.image,
      };

      await d1.prepare(
        `UPDATE products SET name = ?, description = ?, price_per_kg = ?, stock_kg = ?, is_in_stock = ?, is_todays_special = ?, category = ?, image = ?, updated_at = ? WHERE id = ?`
      ).bind(updated.name, updated.description, updated.pricePerKg, updated.stockKg, updated.isInStock, updated.isTodaysSpecial, updated.category, updated.image, updatedAt, id).run();

      return {
        id,
        ...updated,
        isInStock: Boolean(updated.isInStock),
        isTodaysSpecial: Boolean(updated.isTodaysSpecial),
        updatedAt
      };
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
      const { results } = await d1.prepare(
        `SELECT id, customer_name as customerName, customer_phone as customerPhone,
                items_json as itemsJson, items_total as itemsTotal, delivery_distance_km as deliveryDistanceKm,
                delivery_fee as deliveryFee, grand_total as grandTotal, status, delivery_address as deliveryAddress,
                payment_method as paymentMethod, special_instructions as specialInstructions,
                fulfillment_tier as fulfillmentTier, scheduled_delivery_time as scheduledDeliveryTime,
                created_at as createdAt, updated_at as updatedAt
         FROM orders ORDER BY created_at DESC`
      ).all<any>();

      return results.map(row => ({
        ...row,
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
      const id = orderData.id || `ord-${Date.now().toString(36).slice(-6)}`;
      const now = new Date().toISOString();
      const itemsJson = JSON.stringify(orderData.items || []);

      await d1.prepare(
        `INSERT INTO orders 
         (id, customer_name, customer_phone, items_json, items_total, delivery_distance_km, delivery_fee, grand_total, status, delivery_address, payment_method, special_instructions, fulfillment_tier, scheduled_delivery_time, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id,
        orderData.customerName || 'Valued Customer',
        orderData.customerPhone || '',
        itemsJson,
        orderData.itemsTotal || 0,
        orderData.deliveryDistanceKm || 0,
        orderData.deliveryFee || 0,
        orderData.grandTotal || 0,
        orderData.status || 'pending_verification',
        orderData.deliveryAddress || '',
        orderData.paymentMethod || 'Cash on Delivery',
        orderData.specialInstructions || '',
        orderData.fulfillmentTier || 'general_order',
        orderData.scheduledDeliveryTime || now,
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
        grandTotal: orderData.grandTotal || 0,
        status: orderData.status || 'pending_verification',
        deliveryAddress: orderData.deliveryAddress || '',
        paymentMethod: orderData.paymentMethod || 'Cash on Delivery',
        specialInstructions: orderData.specialInstructions || '',
        fulfillmentTier: orderData.fulfillmentTier || 'general_order',
        scheduledDeliveryTime: orderData.scheduledDeliveryTime || now,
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
