"use client";

import React, { useState, useMemo } from "react";
import { UserAccount } from "../types";
import { Users, Phone, MapPin, ShoppingBag, Search, RefreshCw, Check } from "lucide-react";

interface UsersManagementProps {
  users: UserAccount[];
  onRefresh: () => Promise<void> | void;
}

export default function UsersManagement({ users, onRefresh }: UsersManagementProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
      setRefreshToast("Customer directory updated");
      setTimeout(() => setRefreshToast(null), 2500);
    } finally {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = (u.name || "").toLowerCase();
      const phone = (u.phone || "").toLowerCase();
      const area = (u.address || "").toLowerCase();
      return name.includes(q) || phone.includes(q) || area.includes(q);
    });
  }, [users, searchQuery]);

  const totalOrdersCount = useMemo(
    () => users.reduce((sum, u) => sum + (Number(u.orderCount) || 0), 0),
    [users]
  );

  const uniqueAreasCount = useMemo(() => {
    const areas = new Set(
      users
        .map((u) => (u.address || "Others / Custom Area").trim().toLowerCase())
        .filter(Boolean)
    );
    return areas.size;
  }, [users]);

  const formatPhoneDisplay = (rawPhone: string) => {
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length === 12 && digits.startsWith("91")) {
      return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }
    return rawPhone;
  };

  return (
    <div className="users-management-view">
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <h2
            className="admin-page-title"
            style={{
              fontSize: "1.6rem",
              fontWeight: 900,
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
            }}
          >
            <Users size={24} style={{ color: "#00d2ff" }} />
            Registered Customers &amp; Orders
          </h2>
          <p
            className="admin-page-subtitle"
            style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.85)" }}
          >
            Customer directory showing customer name, phone number, delivery area, and delivered orders count.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {refreshToast && (
            <div
              style={{
                background: "rgba(16, 185, 129, 0.9)",
                color: "#ffffff",
                padding: "0.4rem 0.85rem",
                borderRadius: "10px",
                fontSize: "0.82rem",
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <Check size={14} /> {refreshToast}
            </div>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRefresh}
            disabled={isRefreshing}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              cursor: isRefreshing ? "not-allowed" : "pointer",
              opacity: isRefreshing ? 0.8 : 1,
            }}
          >
            <RefreshCw size={16} className={isRefreshing ? "spin-icon" : ""} />
            {isRefreshing ? "Refreshing..." : "Refresh Users"}
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="kpi-grid" style={{ marginBottom: "1.5rem" }}>
        <div className="kpi-card">
          <div>
            <span className="kpi-label">Registered Users</span>
            <div className="kpi-value">{users.length}</div>
          </div>
          <div className="kpi-icon-box" style={{ background: "rgba(0, 210, 255, 0.14)", color: "#0284c7" }}>
            <Users size={22} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <span className="kpi-label">Delivered User Orders</span>
            <div className="kpi-value">{totalOrdersCount}</div>
          </div>
          <div className="kpi-icon-box" style={{ background: "rgba(16, 185, 129, 0.14)", color: "#059669" }}>
            <ShoppingBag size={22} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <span className="kpi-label">Delivery Areas Served</span>
            <div className="kpi-value">{uniqueAreasCount}</div>
          </div>
          <div className="kpi-icon-box" style={{ background: "rgba(255, 183, 3, 0.16)", color: "#d97706" }}>
            <MapPin size={22} />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="glass-card" style={{ marginBottom: "1.5rem", padding: "1rem 1.25rem" }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <Search
            size={18}
            style={{ position: "absolute", left: "14px", color: "#64748b", pointerEvents: "none" }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone number, or area..."
            className="input-control"
            style={{ paddingLeft: "2.5rem", width: "100%" }}
          />
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <div className="glass-card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
          <Users size={36} style={{ color: "#94a3b8", margin: "0 auto 0.75rem" }} />
          <p style={{ fontWeight: 700, fontSize: "1rem", color: "#0f172a", marginBottom: "0.25rem" }}>
            {users.length === 0 ? "No registered users yet" : "No users match your search"}
          </p>
          <span style={{ fontSize: "0.86rem", color: "#64748b" }}>
            {users.length === 0
              ? "Customers who sign up on the storefront will appear here with their area and order count."
              : "Try searching with a different name, phone number, or delivery area."}
          </span>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="admin-desktop-only">
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone Number</th>
                    <th>Delivery Area</th>
                    <th>No. of Orders (Delivered)</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>
                          {user.name && user.name.trim() ? user.name : "Not provided"}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: "#0369a1", fontFamily: "monospace", fontSize: "0.9rem" }}>
                          {formatPhoneDisplay(user.phone)}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            background: "#f1f5f9",
                            color: "#334155",
                            padding: "0.28rem 0.65rem",
                            borderRadius: "8px",
                            fontSize: "0.82rem",
                            fontWeight: 600,
                          }}
                        >
                          <MapPin size={13} style={{ color: "#0284c7", flexShrink: 0 }} />
                          {user.address || "Others / Custom Area"}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            padding: "0.28rem 0.75rem",
                            borderRadius: "9999px",
                            background: user.orderCount > 0 ? "#dcfce7" : "#f1f5f9",
                            color: user.orderCount > 0 ? "#15803d" : "#64748b",
                            fontWeight: 800,
                            fontSize: "0.86rem",
                          }}
                          title="Delivered orders count"
                        >
                          <ShoppingBag size={13} />
                          {user.orderCount}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="admin-mobile-only">
            {filteredUsers.map((user) => (
              <div key={user.id} className="admin-mobile-card">
                <div className="admin-mobile-card-row">
                  <div style={{ fontWeight: 800, fontSize: "1rem", color: "#0f172a" }}>
                    {user.name && user.name.trim() ? user.name : "Not provided"}
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      padding: "0.24rem 0.65rem",
                      borderRadius: "9999px",
                      background: user.orderCount > 0 ? "#dcfce7" : "#f1f5f9",
                      color: user.orderCount > 0 ? "#15803d" : "#64748b",
                      fontWeight: 800,
                      fontSize: "0.78rem",
                    }}
                  >
                    <ShoppingBag size={12} />
                    {user.orderCount} Delivered
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                    color: "#0369a1",
                  }}
                >
                  <Phone size={14} style={{ flexShrink: 0 }} />
                  <span>{formatPhoneDisplay(user.phone)}</span>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.45rem",
                    fontSize: "0.84rem",
                    color: "#334155",
                    background: "#f8fafc",
                    padding: "0.45rem 0.65rem",
                    borderRadius: "8px",
                  }}
                >
                  <MapPin size={14} style={{ color: "#0284c7", flexShrink: 0, marginTop: "2px" }} />
                  <span>{user.address || "Others / Custom Area"}</span>
                </div>

                <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
                  Joined:{" "}
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "—"}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
