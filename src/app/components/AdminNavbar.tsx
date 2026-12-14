"use client";

import React from "react";
import Image from "next/image";
import { LayoutDashboard, ShoppingBag, Fish, Truck, Users, MessageSquare, ShieldCheck, LogOut } from "lucide-react";

export type AdminTab = "dashboard" | "orders" | "inventory" | "delivery" | "users" | "notifications";

interface AdminNavbarProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  pendingOrdersCount: number;
  adminUsername?: string | null;
  onOpenSecurity?: () => void;
  onLogout?: () => void;
}

export default function AdminNavbar({
  activeTab,
  setActiveTab,
  pendingOrdersCount,
  adminUsername,
  onOpenSecurity,
  onLogout,
}: AdminNavbarProps) {
  return (
    <header className="admin-header">
      <div className="admin-header-inner">
        {/* Brand Logo & Title */}
        <div className="admin-logo-group">
          <div className="admin-logo-frame">
            <Image
              src="/images/bella_ciao_circle.png"
              alt="Bella Ciao SeaFooods Logo"
              width={40}
              height={40}
              style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }}
              priority
            />
          </div>
          <div className="admin-logo-title">
            <span>BELLA CIAO SEAFOOODS</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="admin-nav-tabs">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`nav-tab-btn ${activeTab === "dashboard" ? "active" : ""}`}
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`nav-tab-btn ${activeTab === "orders" ? "active" : ""}`}
          >
            <ShoppingBag size={16} />
            <span>Orders</span>
            {pendingOrdersCount > 0 && (
              <span className="nav-tab-badge">{pendingOrdersCount}</span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("inventory")}
            className={`nav-tab-btn ${activeTab === "inventory" ? "active" : ""}`}
          >
            <Fish size={16} />
            <span>Inventory</span>
          </button>

          <button
            onClick={() => setActiveTab("delivery")}
            className={`nav-tab-btn ${activeTab === "delivery" ? "active" : ""}`}
          >
            <Truck size={16} />
            <span>Delivery &amp; Pricing</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`nav-tab-btn ${activeTab === "users" ? "active" : ""}`}
          >
            <Users size={16} />
            <span>Users</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`nav-tab-btn ${activeTab === "notifications" ? "active" : ""}`}
          >
            <MessageSquare size={16} />
            <span>Notifications</span>
          </button>

          {/* Security Tab */}
          {onOpenSecurity && (
            <button
              onClick={onOpenSecurity}
              className="nav-tab-btn security-tab-btn"
              title="Manage Admin Security & Account"
            >
              <ShieldCheck size={16} />
              <span>Security</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

