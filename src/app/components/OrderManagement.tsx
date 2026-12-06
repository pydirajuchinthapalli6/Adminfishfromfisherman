"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Order, OrderStatus, formatINR, USD_TO_INR } from "../types";
import { CheckCircle, Truck, CheckCheck, MessageSquare, ExternalLink, RefreshCw, PhoneCall, Check, XCircle, Trash2, Scissors, PackageCheck, AlertCircle, MapPin, Eye, Calendar } from "lucide-react";

interface OrderManagementProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onRefresh: () => Promise<void> | void;
}

import { generateFullPinToPinWhatsAppText, getStatusNotificationMessage, calculateSlabFee } from "../lib/notifications";
export { generateFullPinToPinWhatsAppText, getStatusNotificationMessage, calculateSlabFee };

export default function OrderManagement({
  orders,
  onUpdateOrderStatus,
  onDeleteOrder,
  onRefresh,
}: OrderManagementProps) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);

  // Keep selected order updated when orders array refreshes
  useEffect(() => {
    if (selectedOrder) {
      const updated = orders.find((o) => o.id === selectedOrder.id);
      if (updated) setSelectedOrder(updated);
    }
  }, [orders]);

  const handleRefreshClick = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      setLastRefreshedAt(timeStr);
      setRefreshToast("Live orders refreshed successfully!");
      setTimeout(() => setRefreshToast(null), 3000);
    } catch (err) {
      console.error("Failed to refresh live orders:", err);
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filterStatus === "all") return true;
    return o.status === filterStatus;
  });

  const openNormalSmsMessage = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const encoded = encodeURIComponent(text);
    window.open(`sms:${formattedPhone}?body=${encoded}`, "_blank");
  };

  const openWhatsAppPreview = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/${formattedPhone}?text=${encoded}`, "_blank");
  };

  const ADMIN_WHATSAPP_NUMBER = "919032628352";

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus, note?: string) => {
    setUpdatingId(order.id);
    try {
      await onUpdateOrderStatus(order.id, nextStatus, note);

      const msgText = getStatusNotificationMessage(order, nextStatus, note);

      // Log notification to backend API
      try {
        await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: order.id,
            customMessage: msgText,
            phone: order.customerPhone,
          }),
        });
      } catch (err) {
        console.error("Failed to log status notification:", err);
      }

      // Send status notification message to customer phone number via WhatsApp
      if (order.customerPhone) {
        openWhatsAppPreview(order.customerPhone, msgText);
      }

      if (selectedOrder && selectedOrder.id === order.id) {
        const updated = orders.find((o) => o.id === order.id);
        if (updated) setSelectedOrder(updated);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteClick = async (order: Order) => {
    if (window.confirm(`Are you sure you want to permanently delete order #${order.id} for ${order.customerName}?`)) {
      setUpdatingId(order.id);
      try {
        await onDeleteOrder(order.id);
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder(null);
        }
      } finally {
        setUpdatingId(null);
      }
    }
  };

  return (
    <div className="order-management-view">
      {/* Header Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
            <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={40} height={40} style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }} />
          </div>
          <div>
            <h2 className="admin-page-title" style={{ fontSize: "1.6rem", fontWeight: 900, color: "#ffffff" }}>Order Management &amp; Customer Updates</h2>
            <p className="admin-page-subtitle" style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.85)" }}>
              Accept boat orders, check processing &amp; packaging details, manage cancellations, and send WhatsApp summaries.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {refreshToast && (
            <div style={{ background: "rgba(16, 185, 129, 0.9)", color: "#ffffff", padding: "0.4rem 0.85rem", borderRadius: "10px", fontSize: "0.82rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.35rem", boxShadow: "0 4px 14px rgba(16, 185, 129, 0.4)" }}>
              <Check size={14} /> {refreshToast}
            </div>
          )}
          {lastRefreshedAt && !refreshToast && (
            <span style={{ fontSize: "0.8rem", color: "rgba(255, 255, 255, 0.85)", fontWeight: 700, background: "rgba(255, 255, 255, 0.12)", padding: "0.35rem 0.75rem", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.2)" }}>
              Updated at {lastRefreshedAt}
            </span>
          )}
          <button
            className="btn-secondary"
            onClick={handleRefreshClick}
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
            {isRefreshing ? "Refreshing..." : "Refresh Live Orders"}
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div style={{ display: "flex", gap: "0.6rem", marginBottom: "1.75rem", overflowX: "auto", paddingBottom: "0.5rem" }}>
        {[
          { id: "all", label: "All Orders" },
          { id: "pending_verification", label: "Pending Verification" },
          { id: "accepted", label: "Accepted" },
          { id: "out_for_delivery", label: "Out for Delivery" },
          { id: "delivered", label: "Delivered" },
          { id: "cancelled", label: "Cancelled" },
        ].map((tab) => {
          const isActive = filterStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`btn-secondary btn-sm ${isActive ? "btn-primary" : ""}`}
              style={{
                whiteSpace: "nowrap",
                fontWeight: 800,
                background: isActive ? "linear-gradient(135deg, #0052cc, #002b80)" : "#ffffff",
                color: isActive ? "#ffffff" : "#0f172a",
                border: isActive ? "2px solid #00d2ff" : "1.5px solid #cbd5e1",
                boxShadow: isActive ? "0 4px 16px rgba(0, 82, 204, 0.5), 0 0 12px rgba(0, 210, 255, 0.4)" : "none",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Orders Table (Desktop) */}
      <div className="admin-desktop-only">
      <div className="admin-table-wrapper" style={{ marginBottom: "2rem" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: "150px", textAlign: "left" }}>Order ID &amp; Time</th>
              <th style={{ width: "170px", textAlign: "left" }}>Customer &amp; Location</th>
              <th style={{ textAlign: "left" }}>Catch Items &amp; Processing</th>
              <th style={{ width: "125px", textAlign: "center" }}>Grand Total</th>
              <th style={{ width: "130px", textAlign: "center" }}>Status</th>
              <th style={{ width: "210px", textAlign: "center" }}>Actions &amp; Cancellation</th>
              <th style={{ width: "150px", textAlign: "center" }}>View Details</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "4rem 2rem", color: "#64748b" }}>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#475569" }}>No orders found</div>
                  <p style={{ fontSize: "0.85rem", marginTop: "0.25rem", color: "#64748b" }}>
                    There are no orders matching the &quot;{filterStatus.replace("_", " ")}&quot; filter.
                  </p>
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  {/* Column 1: Order ID & Time */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem" }}>
                    <div style={{ fontWeight: 900, color: "#0066fe", fontFamily: "monospace", fontSize: "0.95rem", letterSpacing: "0.5px" }}>
                      #{order.id}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 700, marginTop: "0.35rem", display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.25rem", color: "#334155" }}>
                        <Calendar size={13} style={{ color: "#0066fe", flexShrink: 0 }} />
                        {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span style={{ fontSize: "0.74rem", color: "#64748b", paddingLeft: "1.1rem" }}>
                        {new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
                      </span>
                    </div>
                  </td>

                  {/* Column 2: Customer & Location */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem" }}>
                    <div style={{ fontWeight: 800, color: "#0f172a", fontSize: "0.92rem" }}>{order.customerName}</div>
                    <div style={{ fontSize: "0.82rem", color: "#0284c7", fontWeight: 700, marginTop: "0.2rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <PhoneCall size={12} /> {order.customerPhone}
                    </div>
                    {order.deliveryDistanceKm !== undefined && (
                      <div style={{ fontSize: "0.75rem", color: "#475569", marginTop: "0.35rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <MapPin size={12} style={{ color: "#059669", flexShrink: 0 }} />
                        <span>{order.deliveryDistanceKm} km from Depot</span>
                      </div>
                    )}
                  </td>

                  {/* Column 3: Catch Items & Processing */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                      {order.items.map((it, i) => (
                        <div key={i} style={{ background: "#f8fafc", padding: "0.45rem 0.65rem", borderRadius: "8px", border: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 800, fontSize: "0.84rem", color: "#1e293b" }}>
                            {it.productName} <span style={{ color: "#0066fe" }}>({it.quantityKg}kg)</span>
                          </span>
                          <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                            <span style={{ fontSize: "0.72rem", padding: "2px 6px", borderRadius: "5px", background: it.processingType === "cut" ? "#fef3c7" : "#e0f2fe", color: it.processingType === "cut" ? "#92400e" : "#0369a1", fontWeight: 800 }}>
                              {it.processingType === "cut" ? "Cut" : "Whole"}
                            </span>
                            <span style={{ fontSize: "0.72rem", padding: "2px 6px", borderRadius: "5px", background: it.packagingType === "ice" ? "#e0f2fe" : "#f1f5f9", color: it.packagingType === "ice" ? "#0369a1" : "#475569", fontWeight: 800 }}>
                              {it.packagingType === "ice" ? "Ice Pack" : "Normal"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>

                  {/* Column 4: Grand Total */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem", textAlign: "center" }}>
                    <div style={{ fontWeight: 900, fontSize: "1.02rem", color: "#0f172a", background: "#f1f5f9", padding: "0.45rem 0.75rem", borderRadius: "8px", display: "inline-block", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                      {formatINR(order.grandTotal)}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "0.35rem", fontWeight: 700 }}>
                      {order.paymentMethod || "COD"}
                    </div>
                    {order.rewardApplied && (
                      <div
                        title={order.rewardDetails || order.rewardTitle || "Loyalty Reward Applied"}
                        style={{ fontSize: "0.68rem", color: "#047857", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "9999px", padding: "2px 7px", marginTop: "4px", display: "inline-block", fontWeight: 800 }}
                      >
                        {order.userOrderNumber ? `#${order.userOrderNumber} ` : ""}
                        {order.rewardDiscountInr && order.rewardDiscountInr > 0
                          ? `Reward (-₹${order.rewardDiscountInr})`
                          : "Reward Item"}
                      </div>
                    )}
                  </td>

                  {/* Column 5: Status */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem", textAlign: "center" }}>
                    <span className={`badge badge-${order.status}`} style={{ textTransform: "capitalize", padding: "0.4rem 0.8rem", fontSize: "0.78rem", fontWeight: 800, display: "inline-block" }}>
                      {order.status.replace("_", " ")}
                    </span>
                  </td>

                  {/* Column 6: Actions & Cancellation */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
                      {(order.status === "pending_verification" || (order.status as string) === "pending") && (
                        <button
                          disabled={updatingId === order.id}
                          className="btn-primary btn-sm"
                          onClick={() => handleStatusChange(order, "accepted")}
                          title="Accept order and send notification to customer"
                          style={{ background: "linear-gradient(135deg, #0066fe, #0284c7)", boxShadow: "0 2px 8px rgba(0, 102, 254, 0.3)" }}
                        >
                          <CheckCircle size={13} /> Accept Order
                        </button>
                      )}

                      {order.status === "accepted" && (
                        <button
                          disabled={updatingId === order.id}
                          className="btn-primary btn-sm"
                          onClick={() => handleStatusChange(order, "out_for_delivery")}
                          title="Mark order as out for delivery and send notification to customer"
                          style={{ background: "linear-gradient(135deg, #0284c7, #0369a1)", boxShadow: "0 2px 8px rgba(2, 132, 199, 0.3)" }}
                        >
                          <Truck size={13} /> Out for Delivery
                        </button>
                      )}

                      {order.status === "out_for_delivery" && (
                        <button
                          disabled={updatingId === order.id}
                          className="btn-primary btn-sm"
                          style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)" }}
                          onClick={() => handleStatusChange(order, "delivered")}
                          title="Mark order as delivered and send notification to customer"
                        >
                          <CheckCheck size={13} /> Delivered
                        </button>
                      )}

                      {order.status !== "delivered" && order.status !== "cancelled" && (
                        <button
                          disabled={updatingId === order.id}
                          className="btn-secondary btn-sm"
                          style={{ color: "#dc2626", borderColor: "#fecaca", padding: "0.25rem 0.55rem" }}
                          onClick={() => handleStatusChange(order, "cancelled")}
                          title="Cancel Order"
                        >
                          <XCircle size={13} /> Cancel
                        </button>
                      )}

                      <button
                        disabled={updatingId === order.id}
                        className="btn-secondary btn-sm"
                        style={{ color: "#b91c1c", background: "#fef2f2", borderColor: "#fca5a5", padding: "0.25rem 0.55rem" }}
                        onClick={() => handleDeleteClick(order)}
                        title="Remove order permanently"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </td>

                  {/* Column 7: View Details */}
                  <td style={{ verticalAlign: "middle", padding: "1.1rem 0.85rem", textAlign: "center" }}>
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => setSelectedOrder(order)}
                      style={{ padding: "0.4rem 0.75rem", fontSize: "0.78rem", fontWeight: 800, color: "#0066fe", borderColor: "#bfdbfe", background: "#eff6ff", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                    >
                      <Eye size={13} /> View Order Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>

      {/* Orders Cards (Phone Interface) */}
      <div className="admin-mobile-only">
        {filteredOrders.length === 0 ? (
          <div className="admin-mobile-card" style={{ textAlign: "center", padding: "2.25rem 1rem", color: "#64748b" }}>
            <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#475569" }}>No orders found</div>
            <p style={{ fontSize: "0.84rem", marginTop: "0.25rem", color: "#64748b" }}>
              There are no orders matching the &quot;{filterStatus.replace("_", " ")}&quot; filter.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} className="admin-mobile-card">
              <div className="admin-mobile-card-row">
                <div>
                  <div style={{ fontWeight: 900, color: "#0066fe", fontFamily: "monospace", fontSize: "1rem" }}>
                    #{order.id}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
                    {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} •{" "}
                    {new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
                  </div>
                </div>
                <span className={`badge badge-${order.status}`} style={{ textTransform: "capitalize" }}>
                  {order.status.replace("_", " ")}
                </span>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: "10px", padding: "0.65rem 0.75rem", border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 800, color: "#0f172a", fontSize: "0.94rem" }}>{order.customerName}</div>
                <div style={{ fontSize: "0.82rem", color: "#0284c7", fontWeight: 700, marginTop: "2px", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <PhoneCall size={13} /> {order.customerPhone}
                </div>
                {order.deliveryDistanceKm !== undefined && (
                  <div style={{ fontSize: "0.76rem", color: "#475569", marginTop: "3px", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <MapPin size={12} style={{ color: "#059669" }} />
                    <span>{order.deliveryDistanceKm} km from Depot</span>
                  </div>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                {order.items.map((it, i) => (
                  <div
                    key={i}
                    style={{
                      background: "#f8fafc",
                      padding: "0.45rem 0.65rem",
                      borderRadius: "8px",
                      border: "1px solid #f1f5f9",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.4rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: "0.84rem", color: "#1e293b" }}>
                      {it.productName} <span style={{ color: "#0066fe" }}>({it.quantityKg}kg)</span>
                    </span>
                    <div style={{ display: "flex", gap: "0.3rem" }}>
                      <span style={{ fontSize: "0.7rem", padding: "2px 6px", borderRadius: "5px", background: it.processingType === "cut" ? "#fef3c7" : "#e0f2fe", color: it.processingType === "cut" ? "#92400e" : "#0369a1", fontWeight: 800 }}>
                        {it.processingType === "cut" ? "Cut" : "Whole"}
                      </span>
                      <span style={{ fontSize: "0.7rem", padding: "2px 6px", borderRadius: "5px", background: it.packagingType === "ice" ? "#e0f2fe" : "#f1f5f9", color: it.packagingType === "ice" ? "#0369a1" : "#475569", fontWeight: 800 }}>
                        {it.packagingType === "ice" ? "Ice Pack" : "Normal"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="admin-mobile-card-row" style={{ paddingTop: "0.5rem", borderTop: "1px solid #e2e8f0" }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: "1.1rem", color: "#0f172a" }}>
                    {formatINR(order.grandTotal)}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 700 }}>
                    {order.paymentMethod || "COD"}
                  </div>
                </div>
                {order.rewardApplied && (
                  <span style={{ fontSize: "0.72rem", color: "#047857", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "9999px", padding: "3px 8px", fontWeight: 800 }}>
                    {order.userOrderNumber ? `#${order.userOrderNumber} ` : ""}
                    {order.rewardDiscountInr && order.rewardDiscountInr > 0 ? `Reward (-₹${order.rewardDiscountInr})` : "Reward Item"}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                {(order.status === "pending_verification" || (order.status as string) === "pending") && (
                  <button
                    disabled={updatingId === order.id}
                    className="btn-primary btn-sm"
                    onClick={() => handleStatusChange(order, "accepted")}
                    style={{ flex: "1 1 130px", justifyContent: "center", background: "linear-gradient(135deg, #0066fe, #0284c7)" }}
                  >
                    <CheckCircle size={13} /> Accept Order
                  </button>
                )}

                {order.status === "accepted" && (
                  <button
                    disabled={updatingId === order.id}
                    className="btn-primary btn-sm"
                    onClick={() => handleStatusChange(order, "out_for_delivery")}
                    style={{ flex: "1 1 130px", justifyContent: "center", background: "linear-gradient(135deg, #0284c7, #0369a1)" }}
                  >
                    <Truck size={13} /> Out for Delivery
                  </button>
                )}

                {order.status === "out_for_delivery" && (
                  <button
                    disabled={updatingId === order.id}
                    className="btn-primary btn-sm"
                    style={{ flex: "1 1 130px", justifyContent: "center", background: "linear-gradient(135deg, #10b981, #059669)" }}
                    onClick={() => handleStatusChange(order, "delivered")}
                  >
                    <CheckCheck size={13} /> Delivered
                  </button>
                )}

                <button
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedOrder(order)}
                  style={{ flex: "1 1 130px", justifyContent: "center", fontWeight: 800, color: "#0066fe", borderColor: "#bfdbfe", background: "#eff6ff" }}
                >
                  <Eye size={13} /> View Details
                </button>

                {order.status !== "delivered" && order.status !== "cancelled" && (
                  <button
                    disabled={updatingId === order.id}
                    className="btn-secondary btn-sm"
                    style={{ color: "#dc2626", borderColor: "#fecaca" }}
                    onClick={() => handleStatusChange(order, "cancelled")}
                  >
                    <XCircle size={13} /> Cancel
                  </button>
                )}

                <button
                  disabled={updatingId === order.id}
                  className="btn-secondary btn-sm"
                  style={{ color: "#b91c1c", background: "#fef2f2", borderColor: "#fca5a5" }}
                  onClick={() => handleDeleteClick(order)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* FULL PIN-TO-PIN ORDER DETAILS & WHATSAPP MODAL */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" style={{ maxWidth: "680px", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={32} height={32} style={{ borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
                <div>
                  <h3 style={{ fontSize: "1.3rem", fontWeight: 900 }}>
                    Order #{selectedOrder.id} — View Order Details
                  </h3>
                  <span className={`badge badge-${selectedOrder.status}`} style={{ marginTop: "0.2rem" }}>
                    {selectedOrder.status.replace("_", " ")}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedOrder(null)} style={{ background: "none", fontSize: "1.4rem", border: "none", cursor: "pointer" }}>
                ✕
              </button>
            </div>

            {/* Customer & Logistics Summary */}
            <div style={{ background: "#f8fafc", padding: "1.1rem", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: "1.05rem", color: "#0f172a" }}>
                    Customer: {selectedOrder.customerName}
                  </div>
                  <div style={{ fontSize: "0.88rem", color: "#0284c7", fontWeight: 800, marginTop: "0.15rem" }}>
                    <PhoneCall size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "0.2rem" }} />
                    {selectedOrder.customerPhone}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.3rem" }}>
                    <Calendar size={14} style={{ color: "#0066fe" }} />
                    <span>Booked: {new Date(selectedOrder.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} at {new Date(selectedOrder.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}</span>
                  </div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#0369a1", marginTop: "0.25rem" }}>
                    Payment Method: {selectedOrder.paymentMethod}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: "0.88rem", color: "#334155", marginTop: "0.6rem", display: "flex", alignItems: "flex-start", gap: "0.4rem" }}>
                <MapPin size={16} className="text-emerald-600" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <strong>Delivery Address:</strong> {selectedOrder.deliveryAddress}
                  <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.1rem" }}>
                    Distance: <strong>{selectedOrder.deliveryDistanceKm} KM</strong> from Fishing Harbour Depot
                  </div>
                </div>
              </div>
            </div>

            {/* Itemized Catch Details (Pin-to-Pin) */}
            <h4 style={{ fontSize: "1.05rem", fontWeight: 900, marginBottom: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "#0f172a" }}>
              <PackageCheck size={20} className="text-blue-600" />
              Catch Items, Processing &amp; Packaging Breakdown
            </h4>

            <div style={{ border: "1px solid #e2e8f0", borderRadius: "14px", overflow: "hidden", marginBottom: "1.25rem" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
                    <th style={{ padding: "0.6rem 0.8rem" }}>Item Name</th>
                    <th style={{ padding: "0.6rem 0.8rem" }}>Qty (KG)</th>
                    <th style={{ padding: "0.6rem 0.8rem" }}>Processing</th>
                    <th style={{ padding: "0.6rem 0.8rem" }}>Packaging</th>
                    <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Total Item Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item, idx) => {
                    const itemRateINR = Math.round(item.pricePerKg * USD_TO_INR);
                    const catchSubtotalINR = itemRateINR * item.quantityKg;
                    const processingFeeINR = item.processingType === "cut" ? calculateSlabFee(item.quantityKg, 2, 20) : 0;
                    const packagingFeeINR = item.packagingType === "ice" ? calculateSlabFee(item.quantityKg, 2, 40) : calculateSlabFee(item.quantityKg, 2, 20);
                    const itemTotalINR = catchSubtotalINR + processingFeeINR + packagingFeeINR;

                    return (
                      <tr key={idx} style={{ borderBottom: idx === selectedOrder.items.length - 1 ? "none" : "1px solid #e2e8f0" }}>
                        <td style={{ padding: "0.65rem 0.8rem", fontWeight: 800, color: "#0f172a" }}>
                          {item.productName}
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                            ₹{itemRateINR.toLocaleString("en-IN")}/kg • Catch: ₹{catchSubtotalINR.toLocaleString("en-IN")}
                          </div>
                        </td>
                        <td style={{ padding: "0.65rem 0.8rem", fontWeight: 800 }}>{item.quantityKg} kg</td>
                        <td style={{ padding: "0.65rem 0.8rem" }}>
                          <span style={{ fontSize: "0.8rem", padding: "0.2rem 0.5rem", borderRadius: "6px", background: item.processingType === "cut" ? "#fef3c7" : "#e0f2fe", color: item.processingType === "cut" ? "#92400e" : "#0369a1", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                            <Scissors size={12} /> {item.processingType === "cut" ? `Cut (+₹${processingFeeINR})` : "Whole (Free)"}
                          </span>
                        </td>
                        <td style={{ padding: "0.65rem 0.8rem" }}>
                          <span style={{ fontSize: "0.8rem", padding: "0.2rem 0.5rem", borderRadius: "6px", background: item.packagingType === "ice" ? "#e0f2fe" : "#f1f5f9", color: item.packagingType === "ice" ? "#0369a1" : "#475569", fontWeight: 800 }}>
                            {item.packagingType === "ice" ? `Ice Pack (+₹${packagingFeeINR})` : `Normal (+₹${packagingFeeINR})`}
                          </span>
                        </td>
                        <td style={{ padding: "0.65rem 0.8rem", textAlign: "right", fontWeight: 900, color: "#0f172a" }}>
                          ₹{itemTotalINR.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Cost Summary Box */}
            {(() => {
              const modalItemsSubtotalINR = Math.round(selectedOrder.itemsTotal * USD_TO_INR);
              const modalProcessingFeeINR = selectedOrder.items.reduce((sum, i) => sum + (i.processingType === "cut" ? calculateSlabFee(i.quantityKg, 2, 20) : 0), 0);
              const modalPackagingFeeINR = selectedOrder.items.reduce((sum, i) => sum + (i.packagingType === "ice" ? calculateSlabFee(i.quantityKg, 2, 40) : calculateSlabFee(i.quantityKg, 2, 20)), 0);
              const modalDeliveryFeeINR = Math.round(selectedOrder.deliveryFee * USD_TO_INR);
              const modalRewardDiscountINR = selectedOrder.rewardApplied ? Math.round(selectedOrder.rewardDiscountInr || 0) : 0;
              const modalCalculatedGrandTotal = Math.max(0, modalItemsSubtotalINR + modalProcessingFeeINR + modalPackagingFeeINR + modalDeliveryFeeINR - modalRewardDiscountINR);
              const modalStoredGrandTotal = Math.round(selectedOrder.grandTotal * USD_TO_INR);
              const modalGrandTotalINR = selectedOrder.rewardApplied
                ? (modalStoredGrandTotal || modalCalculatedGrandTotal)
                : Math.max(modalCalculatedGrandTotal, modalStoredGrandTotal);

              return (
                <div style={{ background: "linear-gradient(135deg, #f0f9ff, #e0f2fe)", padding: "1.1rem", borderRadius: "14px", border: "1px solid #bae6fd", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontSize: "0.9rem", color: "#0369a1" }}>
                    <span>Catch Items Subtotal:</span>
                    <span style={{ fontWeight: 800 }}>₹{modalItemsSubtotalINR.toLocaleString("en-IN")}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontSize: "0.9rem", color: "#0369a1" }}>
                    <span>Processing / Cutting Charges:</span>
                    <span style={{ fontWeight: 800 }}>{modalProcessingFeeINR === 0 ? "Free (₹0)" : `₹${modalProcessingFeeINR.toLocaleString("en-IN")}`}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontSize: "0.9rem", color: "#0369a1" }}>
                    <span>Packaging Charges:</span>
                    <span style={{ fontWeight: 800 }}>₹{modalPackagingFeeINR.toLocaleString("en-IN")}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontSize: "0.9rem", color: "#0369a1" }}>
                    <span>Logistics &amp; Delivery Charge ({selectedOrder.deliveryDistanceKm} KM):</span>
                    <span style={{ fontWeight: 800 }}>{modalDeliveryFeeINR === 0 ? "Free" : `₹${modalDeliveryFeeINR.toLocaleString("en-IN")}`}</span>
                  </div>
                  {selectedOrder.rewardApplied && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem", fontSize: "0.88rem", color: "#047857", background: "#ecfdf5", padding: "0.4rem 0.6rem", borderRadius: "8px", border: "1px solid #a7f3d0" }}>
                      <div>
                        <span style={{ fontWeight: 900 }}>{selectedOrder.rewardTitle || "Loyalty Reward"}</span>
                        {selectedOrder.rewardDetails ? (
                          <div style={{ fontSize: "0.78rem", color: "#065f46" }}>{selectedOrder.rewardDetails}</div>
                        ) : null}
                      </div>
                      <span style={{ fontWeight: 900, whiteSpace: "nowrap" }}>
                        {selectedOrder.rewardDiscountInr && selectedOrder.rewardDiscountInr > 0
                          ? `-₹${selectedOrder.rewardDiscountInr.toLocaleString("en-IN")}`
                          : "Free Item"}
                      </span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #93c5fd", paddingTop: "0.5rem", fontSize: "1.2rem", fontWeight: 900, color: "#0284c7" }}>
                    <span>Grand Total Amount:</span>
                    <span>₹{modalGrandTotalINR.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              );
            })()}

            {/* Special Instructions */}
            {selectedOrder.specialInstructions && selectedOrder.specialInstructions.trim() && (
              <div style={{ background: "#fffbeb", padding: "1rem", borderRadius: "14px", border: "1px solid #fef3c7", marginBottom: "1.25rem" }}>
                <div style={{ fontWeight: 800, color: "#b45309", fontSize: "0.88rem", marginBottom: "0.2rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <AlertCircle size={16} /> Customer Special Instructions:
                </div>
                <div style={{ fontSize: "0.92rem", color: "#78350f" }}>{selectedOrder.specialInstructions}</div>
              </div>
            )}

            {/* Quick Actions & Messaging Dispatch */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", borderTop: "1px solid #e2e8f0", paddingTop: "1rem" }}>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  className="btn-primary btn-sm"
                  style={{ background: "linear-gradient(135deg, #0284c7, #0369a1)", padding: "0.5rem 0.9rem", fontSize: "0.85rem", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                  onClick={() => openNormalSmsMessage(selectedOrder.customerPhone, getStatusNotificationMessage(selectedOrder, selectedOrder.status))}
                >
                  <MessageSquare size={15} /> Send SMS to Customer
                </button>
                <button
                  className="btn-whatsapp btn-sm"
                  style={{ background: "linear-gradient(135deg, #25d366, #128c7e)", padding: "0.5rem 0.9rem", fontSize: "0.85rem", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                  onClick={() => openWhatsAppPreview(selectedOrder.customerPhone, getStatusNotificationMessage(selectedOrder, selectedOrder.status))}
                >
                  <ExternalLink size={15} /> Send WhatsApp to Customer
                </button>
                <button
                  className="btn-secondary btn-sm"
                  style={{ color: "#0369a1", borderColor: "#bae6fd", background: "#f0f9ff", padding: "0.5rem 0.9rem", fontSize: "0.85rem", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                  onClick={() => openWhatsAppPreview("919032628352", generateFullPinToPinWhatsAppText(selectedOrder))}
                >
                  📲 Pass Details to Admin WhatsApp
                </button>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                {selectedOrder.status !== "delivered" && selectedOrder.status !== "cancelled" && (
                  <button
                    className="btn-secondary"
                    style={{ color: "#dc2626", borderColor: "#fecaca" }}
                    onClick={() => handleStatusChange(selectedOrder, "cancelled")}
                  >
                    <XCircle size={16} /> Cancel Order
                  </button>
                )}
                <button
                  className="btn-secondary"
                  style={{ color: "#b91c1c", background: "#fef2f2", borderColor: "#fca5a5" }}
                  onClick={() => handleDeleteClick(selectedOrder)}
                >
                  <Trash2 size={16} /> Remove Order
                </button>
                <button className="btn-secondary" onClick={() => setSelectedOrder(null)}>
                  Close
                </button>
              </div>
            </div>

            {/* Notification Log Timeline */}
            <div style={{ marginTop: "1.5rem", borderTop: "1px dashed #cbd5e1", paddingTop: "1rem" }}>
              <h4 style={{ fontSize: "0.95rem", fontWeight: 800, marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.4rem", color: "#475569" }}>
                <MessageSquare size={16} /> Notification Audit Log
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                {selectedOrder.notificationLogs.map((log) => (
                  <div key={log.id} style={{ background: "#f8fafc", padding: "0.75rem", borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "0.82rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", marginBottom: "0.2rem" }}>
                      <span style={{ fontWeight: 800, color: "#0284c7" }}>{log.status.toUpperCase()}</span>
                      <span>{new Date(log.sentAt).toLocaleString()}</span>
                    </div>
                    <p style={{ color: "#1e293b", margin: 0 }}>{log.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
