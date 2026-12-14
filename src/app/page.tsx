"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import AdminNavbar, { AdminTab } from "./components/AdminNavbar";
import DashboardOverview from "./components/DashboardOverview";
import OrderManagement from "./components/OrderManagement";
import InventoryManagement from "./components/InventoryManagement";
import DeliveryMatrix from "./components/DeliveryMatrix";
import NotificationCenter from "./components/NotificationCenter";
import UsersManagement from "./components/UsersManagement";
import RewardSettings from "./components/RewardSettings";
import AdminLoginModal from "./components/AdminLoginModal";
import AdminSecuritySettings from "./components/AdminSecuritySettings";
import { Product, Order, OrderStatus, DeliveryArea, GlobalDeliveryPricingConfig, CustomerNotificationLog, AnalyticsSummary, RewardConfig, UserAccount } from "./types";

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [loading, setLoading] = useState(true);

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [showSecurityModal, setShowSecurityModal] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>([]);
  const [pricingConfig, setPricingConfig] = useState<GlobalDeliveryPricingConfig>({
    portName: "Fishing Harbour, Visakhapatnam",
    baseKm: 3,
    baseFee: 54,
    perKmFee: 8.5,
    minimumOrderValueFreeDelivery: 1500,
    weightSlabKg: 2,
    cuttingFeePerSlab: 20,
    packagingIceFeePerSlab: 40,
    packagingNormalFeePerSlab: 20,
  });
  const [logs, setLogs] = useState<CustomerNotificationLog[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [instagramUrl, setInstagramUrl] = useState<string>("https://www.instagram.com/bellaciaoseafoods/");
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [rewardConfig, setRewardConfig] = useState<RewardConfig>({
    enabled: true,
    orderInterval: 5,
    title: "5th Order Loyalty Reward",
    description: "Congratulations! As a thank-you for your 5th order, you unlocked 15% OFF on catch items.",
    discountType: "percentage",
    discountValue: 15,
    offerBadge: "15% OFF • 5th Order Reward",
  });
  const productsMutationSeqRef = useRef(0);
  const pendingProductMutationsRef = useRef(0);

  // Check authentication session on mount
  const checkAuthSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setIsAuthenticated(true);
        setAdminUsername(data.username);
      } else {
        setIsAuthenticated(false);
        setAdminUsername(null);
      }
    } catch {
      setIsAuthenticated(false);
      setAdminUsername(null);
    }
  }, []);

  useEffect(() => {
    checkAuthSession();
  }, [checkAuthSession]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth", { method: "DELETE" });
    } catch {
      // Ignore
    } finally {
      setIsAuthenticated(false);
      setAdminUsername(null);
      setShowSecurityModal(false);
    }
  };

  // ----- Intro State matching userpage -----
  const [showIntro, setShowIntro] = useState(true);
  const [introPhase, setIntroPhase] = useState<"initial" | "enter" | "reveal">("initial");
  const [introExiting, setIntroExiting] = useState(false);

  const closeIntro = useCallback(() => {
    setIntroExiting(true);
    document.body.style.overflow = "";
    setTimeout(() => {
      setShowIntro(false);
      setIntroExiting(false);
    }, 250);
  }, []);

  // Lock body scroll while intro is playing
  useEffect(() => {
    if (showIntro && !introExiting) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showIntro, introExiting]);

  useEffect(() => {
    if (!showIntro) return;

    setIntroPhase("initial");
    setIntroExiting(false);

    const timer0 = setTimeout(() => setIntroPhase("enter"), 60);
    const timer1 = setTimeout(() => setIntroPhase("reveal"), 300);
    const timer2 = setTimeout(() => closeIntro(), 3300);

    return () => {
      clearTimeout(timer0);
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [showIntro, closeIntro]);

  // Safe helper to fetch JSON without throwing uncaught network errors
  const safeFetchJson = async <T,>(url: string, opts: RequestInit): Promise<T | null> => {
    try {
      const res = await fetch(url, opts);
      if (res.ok) {
        return (await res.json()) as T;
      }
    } catch {
      // Catch network errors gracefully without polluting console
    }
    return null;
  };

  // Fetch live state from backend API
  const fetchAllData = useCallback(async () => {
    const prodSeqAtStart = productsMutationSeqRef.current;
    try {
      const t = Date.now();
      const fetchOpts: RequestInit = { cache: "no-store", headers: { "Cache-Control": "no-cache" } };
      const [prodData, ordData, delData, anaData, logData, rewData, usersData, storeSettingsData] = await Promise.all([
        safeFetchJson<Product[]>(`/api/products?_t=${t}`, fetchOpts),
        safeFetchJson<Order[]>(`/api/orders?_t=${t}`, fetchOpts),
        safeFetchJson<{ areas?: DeliveryArea[]; config?: GlobalDeliveryPricingConfig }>(`/api/delivery-zones?_t=${t}`, fetchOpts),
        safeFetchJson<AnalyticsSummary>(`/api/analytics?_t=${t}`, fetchOpts),
        safeFetchJson<CustomerNotificationLog[]>(`/api/whatsapp?_t=${t}`, fetchOpts),
        safeFetchJson<RewardConfig>(`/api/rewards?_t=${t}`, fetchOpts),
        safeFetchJson<UserAccount[]>(`/api/users?_t=${t}`, fetchOpts),
        safeFetchJson<{ instagramUrl?: string }>(`/api/store-settings?_t=${t}`, fetchOpts),
      ]);

      if (prodData && pendingProductMutationsRef.current === 0 && productsMutationSeqRef.current === prodSeqAtStart) {
        setProducts(prodData);
      }
      if (ordData) setOrders(ordData);
      if (delData) {
        if (delData.areas) setDeliveryAreas(delData.areas);
        if (delData.config) setPricingConfig(delData.config);
      }
      if (anaData) setAnalytics(anaData);
      if (logData) setLogs(logData);
      if (rewData) setRewardConfig(rewData);
      if (usersData) setUsers(usersData);
      if (storeSettingsData && typeof storeSettingsData.instagramUrl === "string") {
        setInstagramUrl(storeSettingsData.instagramUrl);
      }
    } catch {
      // Silently handle any unexpected errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(() => {
      fetchAllData();
    }, 10000); // Live sync every 10s
    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Order Handlers
  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus, customNote?: string) => {
    try {
      const res = await fetch("/api/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status, customNote }),
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error updating order status:", err);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      const res = await fetch(`/api/orders?id=${orderId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error deleting order:", err);
    }
  };

  const refreshAnalyticsInBackground = useCallback(() => {
    safeFetchJson<AnalyticsSummary>(`/api/analytics?_t=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    }).then((anaData) => {
      if (anaData) setAnalytics(anaData);
    });
  }, []);

  // Product Handlers (optimistic UI updates + targeted state sync)
  const handleAddProduct = async (newProd: Omit<Product, "id" | "updatedAt">) => {
    productsMutationSeqRef.current += 1;
    pendingProductMutationsRef.current += 1;
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProd),
      });
      if (res.ok) {
        const created: Product = await res.json();
        setProducts((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
        );
        refreshAnalyticsInBackground();
      }
    } catch (err) {
      console.error("Error adding product:", err);
    } finally {
      pendingProductMutationsRef.current = Math.max(0, pendingProductMutationsRef.current - 1);
    }
  };

  const handleUpdateProduct = async (id: string, updates: Partial<Product>) => {
    const mutationSeq = ++productsMutationSeqRef.current;
    pendingProductMutationsRef.current += 1;
    const previousProduct = products.find((p) => p.id === id);

    // Optimistic UI update so toggles (e.g. Add to Fresh Catch / In Stock) react instantaneously
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p))
    );

    try {
      const res = await fetch("/api/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      if (res.ok) {
        const updated: Product = await res.json();
        if (productsMutationSeqRef.current === mutationSeq) {
          setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        }
        if (updates.isInStock !== undefined || updates.isTodaysSpecial !== undefined) {
          refreshAnalyticsInBackground();
        }
      } else if (previousProduct && productsMutationSeqRef.current === mutationSeq) {
        setProducts((prev) => prev.map((p) => (p.id === id ? previousProduct : p)));
      }
    } catch (err) {
      console.error("Error updating product:", err);
      if (previousProduct && productsMutationSeqRef.current === mutationSeq) {
        setProducts((prev) => prev.map((p) => (p.id === id ? previousProduct : p)));
      }
    } finally {
      pendingProductMutationsRef.current = Math.max(0, pendingProductMutationsRef.current - 1);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const mutationSeq = ++productsMutationSeqRef.current;
    pendingProductMutationsRef.current += 1;
    const snapshot = products;

    setProducts((prev) => prev.filter((p) => p.id !== id));

    try {
      const res = await fetch(`/api/products?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        refreshAnalyticsInBackground();
      } else if (productsMutationSeqRef.current === mutationSeq) {
        setProducts(snapshot);
      }
    } catch (err) {
      console.error("Error deleting product:", err);
      if (productsMutationSeqRef.current === mutationSeq) {
        setProducts(snapshot);
      }
    } finally {
      pendingProductMutationsRef.current = Math.max(0, pendingProductMutationsRef.current - 1);
    }
  };

  // Delivery Matrix Handlers
  const handleUpdateDeliveryConfig = async (pricingConfigUpdates: Partial<GlobalDeliveryPricingConfig>) => {
    try {
      const res = await fetch("/api/delivery-zones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pricingConfigUpdates }),
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error updating delivery config:", err);
    }
  };

  const handleUpdateZone = async (zoneId: string, zoneUpdates: Partial<DeliveryArea>) => {
    try {
      const res = await fetch("/api/delivery-zones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoneId, zoneUpdates }),
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error updating zone:", err);
    }
  };

  const handleAddZone = async (newZone: Omit<DeliveryArea, "id">) => {
    try {
      const res = await fetch("/api/delivery-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newZone),
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error adding delivery zone:", err);
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    try {
      const res = await fetch(`/api/delivery-zones?id=${zoneId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error deleting delivery zone:", err);
    }
  };

  // Notification Handlers
  const handleDispatchNotification = async (phone: string, customMessage: string) => {
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, customMessage }),
      });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Error dispatching notification:", err);
    }
  };

  // Reward Settings Handler
  const handleUpdateRewardConfig = async (updates: Partial<RewardConfig>) => {
    try {
      const res = await fetch("/api/rewards", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated: RewardConfig = await res.json();
        setRewardConfig(updated);
      }
    } catch (err) {
      console.error("Error updating reward settings:", err);
    }
  };

  // Store Instagram Account Link Handler
  const handleUpdateInstagramUrl = async (nextInstagramUrl: string): Promise<string> => {
    const res = await fetch("/api/store-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instagramUrl: nextInstagramUrl }),
    });
    if (res.ok) {
      const data = await res.json();
      const saved = typeof data?.instagramUrl === "string" ? data.instagramUrl : nextInstagramUrl;
      setInstagramUrl(saved);
      return saved;
    }
    throw new Error("Failed to save Instagram link");
  };

  const pendingOrdersCount = orders.filter((o) => o.status === "pending_verification").length;

  return (
    <>
      {/* ===== INTRO OVERLAY ===== */}
      {showIntro && (
        <div className={`intro-overlay ${introExiting ? "exiting" : ""}`}>
          <div className="intro-ocean-bg">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="intro-video-element"
            >
              <source src="https://assets.mixkit.co/videos/preview/mixkit-ocean-waves-loop-41539-large.mp4" type="video/mp4" />
            </video>
            
            {/* Cinematic Ambient Lighting & Vignette */}
            <div className="intro-ambient-glow" />
            <div className="intro-ocean-overlay-gradient" />

            {/* Subtle Floating Micro Gold/Cyan Dust Particles */}
            <div className="marine-particles">
              <span className="particle p1" />
              <span className="particle p2" />
              <span className="particle p3" />
              <span className="particle p4" />
              <span className="particle p5" />
              <span className="particle p6" />
            </div>
          </div>

          <div className="intro-animation-container">
            {/* Professional Glassmorphic Brand Card */}
            <div className={`intro-brand-card ${introPhase === "reveal" ? "revealed" : introPhase === "enter" ? "entering" : ""}`}>
              <div className="intro-brand-header">
                <span className="intro-luxury-badge">ADMIN CONTROL PORTAL</span>
              </div>
              <div className="intro-logo-glow">
                <Image
                  src="/images/bella_ciao_circle.png"
                  alt="Bella Ciao SeaFooods Logo"
                  width={84}
                  height={84}
                  className="intro-logo-img"
                  priority
                />
              </div>
              <h1 className="intro-brand-title">
                <span className="part1">BELLA CIAO</span>{" "}
                <span className="part2">SEAFOOODS</span>
              </h1>
              <p className="intro-tagline">
                FRESH FROM THE OCEAN TO YOUR PLATE • LIVE ADMIN DASHBOARD
              </p>
              <div className="intro-enter-badge">
                <span className="intro-status-text">INITIALIZING ADMIN CONTROL SYSTEM</span>
                <div className="intro-progress-bar">
                  <div className="intro-progress-fill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Page Ocean Hero Background matching userpage */}
      <div className="admin-bg-wrapper">
        <Image
          src="/images/hero.avif"
          alt="Visakhapatnam Fishing Harbour at golden hour"
          fill
          className="admin-bg-image"
          priority
          sizes="100vw"
        />
        <div className="admin-bg-overlay" />
        
        {/* Floating Marine Particles */}
        <div className="admin-particles">
          <span className="admin-particle" style={{ width: 6, height: 6, top: "15%", left: "10%", animationDelay: "0s" }} />
          <span className="admin-particle" style={{ width: 10, height: 10, top: "45%", left: "85%", animationDelay: "2s" }} />
          <span className="admin-particle" style={{ width: 8, height: 8, top: "75%", left: "30%", animationDelay: "4s" }} />
          <span className="admin-particle" style={{ width: 12, height: 12, top: "30%", left: "60%", animationDelay: "1s" }} />
        </div>
      </div>

      {/* ===== ADMIN LOGIN MODAL OVERLAY ===== */}
      {isAuthenticated === false && (
        <AdminLoginModal
          onLoginSuccess={(uname) => {
            setIsAuthenticated(true);
            setAdminUsername(uname);
            fetchAllData();
          }}
        />
      )}

      {/* ===== SECURITY SETTINGS MODAL ===== */}
      {showSecurityModal && adminUsername && (
        <AdminSecuritySettings
          currentUsername={adminUsername}
          onClose={() => setShowSecurityModal(false)}
          onCredentialsUpdated={(newUname) => setAdminUsername(newUname)}
          onLogout={handleLogout}
        />
      )}

      <AdminNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingOrdersCount={pendingOrdersCount}
        adminUsername={adminUsername}
        onOpenSecurity={() => setShowSecurityModal(true)}
        onLogout={handleLogout}
      />

      <main className="admin-main">
        {loading ? (
          <div style={{ textAlign: "center", padding: "5rem", color: "#ffffff" }}>
            <div style={{ fontSize: "1.3rem", fontWeight: 800 }}>Connecting to Port Operations...</div>
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && analytics && (
              <DashboardOverview
                analytics={analytics}
                orders={orders}
                onNavigateToOrders={() => setActiveTab("orders")}
                onNavigateToInventory={() => setActiveTab("inventory")}
              />
            )}

            {activeTab === "orders" && (
              <OrderManagement
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onDeleteOrder={handleDeleteOrder}
                onRefresh={fetchAllData}
              />
            )}

            {activeTab === "inventory" && (
              <InventoryManagement
                products={products}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                instagramUrl={instagramUrl}
                onSaveInstagramUrl={handleUpdateInstagramUrl}
              />
            )}

            {activeTab === "delivery" && (
              <>
                <DeliveryMatrix
                  deliveryAreas={deliveryAreas}
                  pricingConfig={pricingConfig}
                  onUpdateDeliveryConfig={handleUpdateDeliveryConfig}
                  onUpdateZone={handleUpdateZone}
                  onAddZone={handleAddZone}
                  onDeleteZone={handleDeleteZone}
                />
                <RewardSettings
                  key={rewardConfig.updatedAt || "default"}
                  rewardConfig={rewardConfig}
                  products={products}
                  onUpdateRewardConfig={handleUpdateRewardConfig}
                />
              </>
            )}

            {activeTab === "users" && (
              <UsersManagement users={users} onRefresh={fetchAllData} />
            )}

            {activeTab === "notifications" && (
              <NotificationCenter
                logs={logs}
                onDispatchNotification={handleDispatchNotification}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}

