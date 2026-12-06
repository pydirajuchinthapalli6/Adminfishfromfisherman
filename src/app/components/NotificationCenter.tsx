"use client";

import React, { useState } from "react";
import { CustomerNotificationLog } from "../types";
import { MessageSquare, Send, ExternalLink, ShieldCheck, CheckCircle2 } from "lucide-react";

interface NotificationCenterProps {
  logs: CustomerNotificationLog[];
  onDispatchNotification: (phone: string, message: string) => Promise<void>;
}

export default function NotificationCenter({
  logs,
  onDispatchNotification,
}: NotificationCenterProps) {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !message) return;
    setSending(true);
    try {
      await onDispatchNotification(phone, message);
      setPhone("");
      setMessage("");
    } finally {
      setSending(false);
    }
  };

  const openWhatsApp = (customerPhone: string, text: string) => {
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, "_blank");
  };

  return (
    <div className="notification-center-view">
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.5rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <MessageSquare size={24} className="text-blue-600" />
          WhatsApp & Automated Customer Notifications Log
        </h2>
        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Audit real-time status updates dispatched to customers during order acceptance, pick, dispatch, and delivery.
        </p>
      </div>

      {/* Manual Notification Dispatch Form */}
      <div className="glass-card" style={{ marginBottom: "2rem" }}>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "1rem" }}>
          Send Custom Customer WhatsApp Message
        </h3>
        <form onSubmit={handleSubmit} className="admin-notif-form">
          <div>
            <label style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.25rem", display: "block" }}>
              Customer Phone Number
            </label>
            <input
              type="text"
              required
              placeholder="+91 98480 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-control"
            />
          </div>

          <div>
            <label style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.25rem", display: "block" }}>
              Message Body
            </label>
            <input
              type="text"
              required
              placeholder="Your fresh catch of Yellowfin Tuna has just arrived at Fishing Harbour!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input-control"
            />
          </div>

          <div>
            <button type="submit" disabled={sending} className="btn-primary" style={{ whiteSpace: "nowrap" }}>
              <Send size={16} /> {sending ? "Sending..." : "Dispatch Message"}
            </button>
          </div>
        </form>
      </div>

      {/* Notification Logs List (Desktop Table + Mobile Cards) */}
      <div className="admin-desktop-only">
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Customer & Phone</th>
              <th>Order Ref</th>
              <th>Status Stage</th>
              <th>Dispatched Message</th>
              <th>WhatsApp Action</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {new Date(log.sentAt).toLocaleString()}
                  </span>
                </td>

                <td>
                  <div style={{ fontWeight: 700 }}>{log.customerName}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--teal-accent)" }}>{log.customerPhone}</div>
                </td>

                <td>
                  <span style={{ fontWeight: 800, color: "var(--ocean-surface)", fontFamily: "monospace" }}>
                    #{log.orderId}
                  </span>
                </td>

                <td>
                  <span className={`badge badge-${log.status}`}>
                    {log.status.replace("_", " ")}
                  </span>
                </td>

                <td>
                  <p style={{ fontSize: "0.85rem", maxWidth: "340px" }}>{log.message}</p>
                </td>

                <td>
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => openWhatsApp(log.customerPhone, log.message)}
                  >
                    <ExternalLink size={14} /> Open WhatsApp
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>

      <div className="admin-mobile-only">
        {logs.map((log) => (
          <div key={log.id} className="admin-mobile-card">
            <div className="admin-mobile-card-row">
              <span style={{ fontWeight: 900, color: "#0066fe", fontFamily: "monospace" }}>
                #{log.orderId}
              </span>
              <span className={`badge badge-${log.status}`}>
                {log.status.replace("_", " ")}
              </span>
            </div>
            <div>
              <div style={{ fontWeight: 800, color: "#0f172a" }}>{log.customerName}</div>
              <div style={{ fontSize: "0.8rem", color: "#0284c7", fontWeight: 700 }}>{log.customerPhone}</div>
              <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "2px" }}>
                {new Date(log.sentAt).toLocaleString()}
              </div>
            </div>
            <p style={{ fontSize: "0.84rem", color: "#334155", background: "#f8fafc", padding: "0.6rem 0.75rem", borderRadius: "10px", margin: 0, border: "1px solid #e2e8f0" }}>
              {log.message}
            </p>
            <button
              className="btn-secondary btn-sm"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => openWhatsApp(log.customerPhone, log.message)}
            >
              <ExternalLink size={14} /> Open WhatsApp
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
