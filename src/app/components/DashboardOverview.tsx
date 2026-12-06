"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnalyticsSummary, Order, formatINR, formatINRRaw } from "../types";
import { ShoppingBag, IndianRupee, TrendingUp, Sparkles, ChevronRight, X, Calendar, PhoneCall, CheckCircle, ShieldCheck, Info } from "lucide-react";

interface DashboardOverviewProps {
  analytics: AnalyticsSummary;
  orders: Order[];
  onNavigateToOrders: () => void;
  onNavigateToInventory: () => void;
}

export type TimeframeFilter = "today" | "weekly" | "monthly" | "all";

export default function DashboardOverview({
  analytics,
  orders,
  onNavigateToOrders,
  onNavigateToInventory,
}: DashboardOverviewProps) {
  const [activeModal, setActiveModal] = useState<"orders" | "sales" | "revenue" | null>(null);
  const [modalTimeframe, setModalTimeframe] = useState<TimeframeFilter>("today");

  const maxRevenue = Math.max(...analytics.dailyRevenueChart.map((d) => Math.max(d.revenue, d.sales || 0)), 1000);

  // Filter orders according to timeframe and active modal view (Orders vs Sales vs Confirmed Revenue)
  const getFilteredOrders = (tf: TimeframeFilter, type: "orders" | "sales" | "revenue" | null) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - 7);
    const startOfMonth = new Date(startOfToday);
    startOfMonth.setDate(startOfToday.getDate() - 30);

    return orders.filter((o) => {
      const orderDate = new Date(o.createdAt);

      let inTimeframe = true;
      if (tf === "today") inTimeframe = orderDate >= startOfToday;
      else if (tf === "weekly") inTimeframe = orderDate >= startOfWeek;
      else if (tf === "monthly") inTimeframe = orderDate >= startOfMonth;

      if (!inTimeframe) return false;

      // Filter by active modal context
      if (type === "revenue") {
        return o.status === "delivered"; // ONLY delivered orders count for Confirmed Revenue
      }
      if (type === "sales") {
        return o.status !== "cancelled"; // Placed active orders
      }

      return true; // "orders" shows all
    });
  };

  // Helper to open modal with pre-selected timeframe
  const handleOpenModal = (type: "orders" | "sales" | "revenue", tf: TimeframeFilter, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveModal(type);
    setModalTimeframe(tf);
  };

  // Helper to get order count based on timeframe
  const getOrderCount = (tf: TimeframeFilter) => {
    switch (tf) {
      case "today":
        return analytics.todaysOrdersCount;
      case "weekly":
        return analytics.weeklyOrdersCount;
      case "monthly":
        return analytics.monthlyOrdersCount;
      case "all":
        return analytics.totalOrdersCount;
    }
  };

  // Helper to get sales amount (gross active orders) based on timeframe
  const getSalesAmount = (tf: TimeframeFilter) => {
    switch (tf) {
      case "today":
        return analytics.todaysSalesINR;
      case "weekly":
        return analytics.weeklySalesINR;
      case "monthly":
        return analytics.monthlySalesINR;
      case "all":
        return analytics.totalSalesINR || analytics.todaysSalesINR;
    }
  };

  // Helper to get confirmed revenue (delivered orders only) based on timeframe
  const getRevenueAmount = (tf: TimeframeFilter) => {
    switch (tf) {
      case "today":
        return analytics.todaysRevenueINR || 0;
      case "weekly":
        return analytics.weeklyRevenueINR || 0;
      case "monthly":
        return analytics.monthlyRevenueINR || 0;
      case "all":
        return analytics.totalRevenueINR || 0;
    }
  };

  const currentFilteredOrders = getFilteredOrders(modalTimeframe, activeModal);

  return (
    <div className="dashboard-view">
      {/* Immersive Welcome Banner */}
      <div className="admin-welcome-banner">
        <div className="banner-content" style={{ maxWidth: "680px" }}>
          <div className="banner-badge">
            <span className="banner-badge-dot" />
            LIVE OPERATIONS • FISHING HARBOUR, VIZAG
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.75rem" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
                boxShadow: "0 0 16px rgba(255, 213, 79, 0.24)",
              }}
            >
              <Image
                src="/images/bella_ciao_circle.png"
                alt="Bella Ciao SeaFooods Logo"
                width={48}
                height={48}
                style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }}
                priority
              />
            </div>
            <div>
              <h2 className="admin-banner-title" style={{ fontSize: "2.1rem", fontWeight: 900, lineHeight: 1.1 }}>
                Bella Ciao SeaFooods Operations
              </h2>
              <p className="admin-banner-subtitle" style={{ fontSize: "0.95rem", color: "rgba(255, 255, 255, 0.85)", marginTop: "0.2rem" }}>
                Monitor live order volume, gross booked sales, and verified delivered revenue.
              </p>
            </div>
          </div>
        </div>

        <div className="admin-banner-actions" style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", zIndex: 2 }}>
          <button className="btn-primary" onClick={onNavigateToOrders}>
            <ShoppingBag size={18} /> Manage All Orders
          </button>
          <button
            className="btn-secondary"
            onClick={onNavigateToInventory}
            style={{ background: "rgba(255,255,255,0.2)", color: "#fff", borderColor: "rgba(255,255,255,0.4)" }}
          >
            <Sparkles size={18} /> Catalog &amp; Specials
          </button>
        </div>
      </div>

      {/* 3 Main Interactive Cards: Orders, Booked Sales, Confirmed Revenue */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: "1.5rem", marginBottom: "2.25rem" }}>
        
        {/* CARD 1: ORDERS */}
        <div
          className="glass-card"
          onClick={() => handleOpenModal("orders", "today")}
          style={{
            cursor: "pointer",
            background: "linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(240, 249, 255, 0.94))",
            border: "1.5px solid rgba(0, 210, 255, 0.4)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.85rem" }}>
            <div>
              <span className="badge" style={{ background: "#e0f2fe", color: "#0284c7", fontWeight: 800 }}>
                VOLUME METRICS
              </span>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 900, color: "#0f172a", marginTop: "0.3rem" }}>
                Orders Overview
              </h3>
            </div>
            <div className="kpi-icon-wrapper kpi-blue">
              <ShoppingBag size={26} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", marginBottom: "0.85rem" }}>
            <span style={{ fontSize: "2.8rem", fontWeight: 900, color: "#0066fe", fontFamily: "var(--font-heading)", lineHeight: 1 }}>
              {analytics.todaysOrdersCount}
            </span>
            <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#475569" }}>
              Orders Today
            </span>
          </div>

          {/* Timeframe Selector Pills */}
          <div style={{ display: "flex", gap: "0.3rem", background: "#f1f5f9", padding: "0.25rem", borderRadius: "12px" }}>
            {(["today", "weekly", "monthly", "all"] as TimeframeFilter[]).map((tf) => (
              <button
                key={tf}
                onClick={(e) => handleOpenModal("orders", tf, e)}
                style={{
                  flex: 1,
                  padding: "0.4rem 0.5rem",
                  borderRadius: "8px",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                  background: tf === "today" ? "#0066fe" : "#ffffff",
                  color: tf === "today" ? "#ffffff" : "#334155",
                  boxShadow: tf === "today" ? "0 2px 8px rgba(0, 102, 254, 0.3)" : "none",
                  transition: "all 0.2s ease",
                  textTransform: "capitalize",
                }}
              >
                {tf} ({getOrderCount(tf)})
              </button>
            ))}
          </div>

          <div style={{ marginTop: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: 800, color: "#0066fe" }}>
            <span>Click to inspect orders breakdown</span>
            <ChevronRight size={16} />
          </div>
        </div>

        {/* CARD 2: BOOKED SALES */}
        <div
          className="glass-card"
          onClick={() => handleOpenModal("sales", "today")}
          style={{
            cursor: "pointer",
            background: "linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(254, 243, 199, 0.6))",
            border: "1.5px solid rgba(245, 158, 11, 0.4)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.85rem" }}>
            <div>
              <span className="badge" style={{ background: "#fef3c7", color: "#b45309", fontWeight: 800 }}>
                BOOKED SALES
              </span>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 900, color: "#0f172a", marginTop: "0.3rem" }}>
                Gross Sales Value
              </h3>
            </div>
            <div className="kpi-icon-wrapper" style={{ background: "#fef3c7", color: "#d97706" }}>
              <IndianRupee size={26} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", marginBottom: "0.3rem" }}>
            <span style={{ fontSize: "2.6rem", fontWeight: 900, color: "#d97706", fontFamily: "var(--font-heading)", lineHeight: 1 }}>
              {formatINRRaw(analytics.todaysSalesINR)}
            </span>
            <span style={{ fontSize: "0.88rem", fontWeight: 800, color: "#475569" }}>
              Sales Today
            </span>
          </div>

          <div style={{ fontSize: "0.76rem", color: "#64748b", fontWeight: 700, marginBottom: "0.85rem" }}>
            Total placed orders (includes pending &amp; active)
          </div>

          {/* Timeframe Selector Pills */}
          <div style={{ display: "flex", gap: "0.3rem", background: "#f1f5f9", padding: "0.25rem", borderRadius: "12px" }}>
            {(["today", "weekly", "monthly", "all"] as TimeframeFilter[]).map((tf) => (
              <button
                key={tf}
                onClick={(e) => handleOpenModal("sales", tf, e)}
                style={{
                  flex: 1,
                  padding: "0.4rem 0.5rem",
                  borderRadius: "8px",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                  background: tf === "today" ? "#d97706" : "#ffffff",
                  color: tf === "today" ? "#ffffff" : "#334155",
                  boxShadow: tf === "today" ? "0 2px 8px rgba(217, 119, 6, 0.3)" : "none",
                  transition: "all 0.2s ease",
                  textTransform: "capitalize",
                }}
              >
                {tf}
              </button>
            ))}
          </div>

          <div style={{ marginTop: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: 800, color: "#d97706" }}>
            <span>Click to inspect sales vs. revenue</span>
            <ChevronRight size={16} />
          </div>
        </div>

        {/* CARD 3: CONFIRMED REVENUE (DELIVERED ONLY) */}
        <div
          className="glass-card"
          onClick={() => handleOpenModal("revenue", "today")}
          style={{
            cursor: "pointer",
            background: "linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(236, 253, 245, 0.94))",
            border: "1.5px solid rgba(16, 185, 129, 0.5)",
            position: "relative",
            overflow: "hidden",
            boxShadow: "0 8px 24px rgba(16, 185, 129, 0.12)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.85rem" }}>
            <div>
              <span className="badge" style={{ background: "#dcfce7", color: "#15803d", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <CheckCircle size={13} /> CONFIRMED REVENUE
              </span>
              <h3 style={{ fontSize: "1.3rem", fontWeight: 900, color: "#0f172a", marginTop: "0.3rem" }}>
                Delivered Revenue
              </h3>
            </div>
            <div className="kpi-icon-wrapper kpi-green">
              <ShieldCheck size={26} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", marginBottom: "0.3rem" }}>
            <span style={{ fontSize: "2.6rem", fontWeight: 900, color: "#059669", fontFamily: "var(--font-heading)", lineHeight: 1 }}>
              {formatINRRaw(analytics.todaysRevenueINR || 0)}
            </span>
            <span style={{ fontSize: "0.88rem", fontWeight: 800, color: "#475569" }}>
              Revenue Today
            </span>
          </div>

          <div style={{ fontSize: "0.76rem", color: "#047857", fontWeight: 700, marginBottom: "0.85rem" }}>
            Realized funds from <strong>Delivered</strong> orders only
          </div>

          {/* Timeframe Selector Pills */}
          <div style={{ display: "flex", gap: "0.3rem", background: "#f1f5f9", padding: "0.25rem", borderRadius: "12px" }}>
            {(["today", "weekly", "monthly", "all"] as TimeframeFilter[]).map((tf) => (
              <button
                key={tf}
                onClick={(e) => handleOpenModal("revenue", tf, e)}
                style={{
                  flex: 1,
                  padding: "0.4rem 0.5rem",
                  borderRadius: "8px",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                  background: tf === "today" ? "#059669" : "#ffffff",
                  color: tf === "today" ? "#ffffff" : "#334155",
                  boxShadow: tf === "today" ? "0 2px 8px rgba(5, 150, 105, 0.3)" : "none",
                  transition: "all 0.2s ease",
                  textTransform: "capitalize",
                }}
              >
                {tf}
              </button>
            ))}
          </div>

          <div style={{ marginTop: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: 800, color: "#059669" }}>
            <span>Click to view confirmed revenue breakdown</span>
            <ChevronRight size={16} />
          </div>
        </div>

      </div>

      {/* 7-Day Revenue & Orders Chart */}
      <div className="glass-card" style={{ marginBottom: "2.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <TrendingUp size={22} className="text-blue-600" />
            7-Day Confirmed Revenue vs. Placed Sales Trend
          </h3>
          <div style={{ display: "flex", gap: "1rem", fontSize: "0.8rem", fontWeight: 800 }}>
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#059669" }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: "#059669" }} /> Confirmed Revenue (Delivered)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#d97706" }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: "#f59e0b" }} /> Placed Sales (Booked)
            </span>
          </div>
        </div>

        <div className="admin-chart-scroll">
          <div className="admin-chart-inner">
            {analytics.dailyRevenueChart.map((dayData, idx) => {
              const salesVal = dayData.sales !== undefined ? dayData.sales : dayData.revenue;
              const revVal = dayData.revenue || 0;

              const revHeight = maxRevenue > 0 ? Math.max(revVal > 0 ? 12 : 4, Math.round((revVal / maxRevenue) * 100)) : 4;
              const salesHeight = maxRevenue > 0 ? Math.max(salesVal > 0 ? 12 : 4, Math.round((salesVal / maxRevenue) * 100)) : 4;

              return (
                <div key={idx} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                  
                  {/* Side-by-side bar columns with money amounts placed directly on top of each bar */}
                  <div style={{ width: "100%", display: "flex", gap: "6px", alignItems: "flex-end", height: "100%" }}>
                    
                    {/* 1. Confirmed Revenue Column (Green Bar) */}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                      <span
                        style={{ fontSize: "0.68rem", fontWeight: 800, color: revVal > 0 ? "#059669" : "#94a3b8", marginBottom: "0.25rem", whiteSpace: "nowrap" }}
                        title={`Confirmed Revenue: ${formatINRRaw(revVal)}`}
                      >
                        {formatINRRaw(revVal)}
                      </span>
                      <div
                        style={{
                          width: "100%",
                          height: `${revHeight}%`,
                          background: revVal > 0 ? "linear-gradient(180deg, #34d399, #059669)" : "#e2e8f0",
                          borderRadius: "6px 6px 0 0",
                          boxShadow: revVal > 0 ? "0 2px 8px rgba(16, 185, 129, 0.3)" : "none",
                          transition: "height 0.4s ease",
                        }}
                        title={`${dayData.day}: Confirmed Revenue ${formatINRRaw(revVal)}`}
                      />
                    </div>

                    {/* 2. Placed Sales Column (Amber Bar) */}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                      <span
                        style={{ fontSize: "0.68rem", fontWeight: 800, color: salesVal > 0 ? "#d97706" : "#94a3b8", marginBottom: "0.25rem", whiteSpace: "nowrap" }}
                        title={`Placed Sales: ${formatINRRaw(salesVal)}`}
                      >
                        {formatINRRaw(salesVal)}
                      </span>
                      <div
                        style={{
                          width: "100%",
                          height: `${salesHeight}%`,
                          background: salesVal > 0 ? "linear-gradient(180deg, #fbbf24, #d97706)" : "#cbd5e1",
                          borderRadius: "6px 6px 0 0",
                          boxShadow: salesVal > 0 ? "0 2px 8px rgba(245, 158, 11, 0.3)" : "none",
                          transition: "height 0.4s ease",
                        }}
                        title={`${dayData.day}: Placed Sales ${formatINRRaw(salesVal)} (${dayData.orders} orders)`}
                      />
                    </div>

                  </div>

                  {/* Day Name Label */}
                  <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#1e293b", marginTop: "0.5rem" }}>
                    {dayData.day}
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Modal displaying 2 distinct blocks: Sales & Confirmed Revenue */}
      {activeModal && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-content" style={{ maxWidth: "860px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={32} height={32} style={{ borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
                <div>
                  <h3 style={{ fontSize: "1.35rem", fontWeight: 900 }}>
                    {activeModal === "orders"
                      ? "Orders Volume & Breakdown"
                      : activeModal === "revenue"
                      ? "Confirmed Revenue Breakdown (Delivered Orders Only)"
                      : "Gross Booked Sales Breakdown"}
                  </h3>
                  <div style={{ fontSize: "0.82rem", color: "#0284c7", fontWeight: 800, textTransform: "uppercase" }}>
                    Selected Timeframe: {modalTimeframe}
                  </div>
                </div>
              </div>
              <button onClick={() => setActiveModal(null)} style={{ background: "none", fontSize: "1.3rem", border: "none", cursor: "pointer" }}>
                <X size={22} />
              </button>
            </div>

            {/* Timeframe Selector Pills inside Modal */}
            <div className="admin-modal-timeframe-bar">
              {(["today", "weekly", "monthly", "all"] as TimeframeFilter[]).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setModalTimeframe(tf)}
                  style={{
                    flex: 1,
                    padding: "0.55rem 0.8rem",
                    borderRadius: "10px",
                    fontSize: "0.85rem",
                    fontWeight: 800,
                    border: "none",
                    cursor: "pointer",
                    background: modalTimeframe === tf
                      ? activeModal === "revenue"
                        ? "#059669"
                        : activeModal === "sales"
                        ? "#d97706"
                        : "#0066fe"
                      : "transparent",
                    color: modalTimeframe === tf ? "#ffffff" : "#475569",
                    boxShadow: modalTimeframe === tf ? "0 4px 12px rgba(0,0,0,0.15)" : "none",
                    transition: "all 0.2s ease",
                    textTransform: "capitalize",
                  }}
                >
                  {tf} ({activeModal === "orders" ? getOrderCount(tf) : formatINRRaw(getRevenueAmount(tf))})
                </button>
              ))}
            </div>

            {/* 2 DISTINCT METRIC BLOCKS: 1 for Sales, 1 for Confirmed Revenue */}
            <div className="admin-modal-summary-grid">
              {/* BLOCK 1: GROSS SALES (BOOKED) */}
              <div style={{ background: "#fffbe6", padding: "1.1rem", borderRadius: "16px", border: "1.5px solid #fde68a" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#b45309", textTransform: "uppercase" }}>
                    BLOCK 1 • GROSS BOOKED SALES
                  </span>
                  <span style={{ fontSize: "0.72rem", background: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: "6px", fontWeight: 800 }}>
                    Placed Orders
                  </span>
                </div>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#d97706", fontFamily: "var(--font-heading)" }}>
                  {formatINRRaw(getSalesAmount(modalTimeframe))}
                </div>
                <p style={{ fontSize: "0.8rem", color: "#78350f", marginTop: "0.4rem", lineHeight: 1.3, fontWeight: 600 }}>
                  Total gross value of all active placed orders (includes Pending Verification, Accepted, &amp; Out for Delivery).
                </p>
              </div>

              {/* BLOCK 2: CONFIRMED REVENUE (DELIVERED ONLY) */}
              <div style={{ background: "#ecfdf5", padding: "1.1rem", borderRadius: "16px", border: "1.5px solid #6ee7b7", position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#047857", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <ShieldCheck size={15} /> BLOCK 2 • CONFIRMED REVENUE
                  </span>
                  <span style={{ fontSize: "0.72rem", background: "#dcfce7", color: "#15803d", padding: "2px 8px", borderRadius: "6px", fontWeight: 800 }}>
                    Delivered Only
                  </span>
                </div>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#059669", fontFamily: "var(--font-heading)" }}>
                  {formatINRRaw(getRevenueAmount(modalTimeframe))}
                </div>
                <p style={{ fontSize: "0.8rem", color: "#064e3b", marginTop: "0.4rem", lineHeight: 1.3, fontWeight: 600 }}>
                  Verified funds from <strong>DELIVERED</strong> orders only. Excludes unaccepted/rejected orders to prevent financial inflation.
                </p>
              </div>
            </div>

            {/* Financial Rule Notice Banner */}
            <div style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.82rem", color: "#475569" }}>
              <Info size={18} style={{ color: "#0066fe", flexShrink: 0 }} />
              <div>
                <strong>Financial Accounting Rule:</strong> Unaccepted or pending orders are kept under <em>Gross Booked Sales</em>. They only convert to <em>Confirmed Revenue</em> once marked as <strong>Delivered</strong> by admin.
              </div>
            </div>

            {/* Orders Details List Table */}
            <h4 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: "0.75rem", color: "#0f172a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>
                {activeModal === "revenue"
                  ? `Delivered Orders (${currentFilteredOrders.length} Records)`
                  : activeModal === "sales"
                  ? `Gross Sales Orders (${currentFilteredOrders.length} Records)`
                  : `Detailed Orders List (${currentFilteredOrders.length} Records)`}
              </span>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b" }}>
                {activeModal === "revenue"
                  ? "Delivered Revenue Orders Only"
                  : `Delivered: ${currentFilteredOrders.filter(o => o.status === 'delivered').length} | Active: ${currentFilteredOrders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length}`}
              </span>
            </h4>

            <div className="admin-desktop-only">
            <div className="admin-table-wrapper" style={{ maxHeight: "260px", overflowY: "auto", marginBottom: "1.25rem" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Catch Items</th>
                    <th>Amount</th>
                    <th>Order Status</th>
                    <th>Revenue Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {currentFilteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                        {activeModal === "revenue"
                          ? "No delivered order records found for this timeframe."
                          : activeModal === "sales"
                          ? "No active sales order records found for this timeframe."
                          : "No order records found for this timeframe."}
                      </td>
                    </tr>
                  ) : (
                    currentFilteredOrders.map((ord) => {
                      const isDelivered = ord.status === "delivered";
                      const isCancelled = ord.status === "cancelled";

                      return (
                        <tr key={ord.id} style={{ background: isDelivered ? "rgba(236, 253, 245, 0.4)" : "transparent" }}>
                          <td>
                            <span style={{ fontWeight: 900, color: "#0066fe", fontFamily: "monospace" }}>
                              #{ord.id}
                            </span>
                            <div style={{ fontSize: "0.75rem", color: "#334155", fontWeight: 700, marginTop: "0.2rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                              <Calendar size={12} style={{ color: "#0066fe", flexShrink: 0 }} />
                              <span>
                                {new Date(ord.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} • {new Date(ord.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 800 }}>{ord.customerName}</div>
                            <div style={{ fontSize: "0.78rem", color: "#0284c7" }}>{ord.customerPhone}</div>
                          </td>
                          <td>
                            <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                              {ord.items.map((i) => `${i.productName} (${i.quantityKg}kg)`).join(", ")}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 900, color: isDelivered ? "#059669" : "#d97706" }}>
                              {formatINR(ord.grandTotal)}
                            </span>
                          </td>
                          <td>
                            <span className={`badge badge-${ord.status}`}>
                              {ord.status.replace("_", " ")}
                            </span>
                          </td>
                          <td>
                            {isDelivered ? (
                              <span className="badge" style={{ background: "#dcfce7", color: "#15803d", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                                <CheckCircle size={12} /> Confirmed Revenue
                              </span>
                            ) : isCancelled ? (
                              <span className="badge" style={{ background: "#fee2e2", color: "#b91c1c", fontWeight: 800 }}>
                                Excluded (Cancelled)
                              </span>
                            ) : (
                              <span className="badge" style={{ background: "#fef3c7", color: "#b45309", fontWeight: 800 }}>
                                Sales Only (Pending Delivery)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            </div>

            <div className="admin-mobile-only" style={{ maxHeight: "260px", overflowY: "auto", marginBottom: "1rem" }}>
              {currentFilteredOrders.length === 0 ? (
                <div style={{ textAlign: "center", padding: "1.5rem 1rem", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>
                  {activeModal === "revenue"
                    ? "No delivered order records found for this timeframe."
                    : activeModal === "sales"
                    ? "No active sales order records found for this timeframe."
                    : "No order records found for this timeframe."}
                </div>
              ) : (
                currentFilteredOrders.map((ord) => {
                  const isDelivered = ord.status === "delivered";
                  return (
                    <div key={ord.id} style={{ background: isDelivered ? "#ecfdf5" : "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                      <div className="admin-mobile-card-row">
                        <span style={{ fontWeight: 900, color: "#0066fe", fontFamily: "monospace" }}>#{ord.id}</span>
                        <span style={{ fontWeight: 900, color: isDelivered ? "#059669" : "#d97706" }}>{formatINR(ord.grandTotal)}</span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: "0.86rem", color: "#0f172a" }}>
                        {ord.customerName} • <span style={{ color: "#0284c7" }}>{ord.customerPhone}</span>
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                        {ord.items.map((i) => `${i.productName} (${i.quantityKg}kg)`).join(", ")}
                      </div>
                      <div className="admin-mobile-card-row">
                        <span className={`badge badge-${ord.status}`}>{ord.status.replace("_", " ")}</span>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: isDelivered ? "#15803d" : "#b45309" }}>
                          {isDelivered ? "Confirmed Revenue" : ord.status === "cancelled" ? "Excluded" : "Booked Sales"}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <button className="btn-secondary" onClick={onNavigateToOrders}>
                Go to Order Management Page
              </button>
              <button className="btn-primary" onClick={() => setActiveModal(null)}>
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

