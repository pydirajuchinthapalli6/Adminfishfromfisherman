"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Product, RewardConfig, USD_TO_INR } from "../types";
import { Award, Check, Fish, Gift, Percent, IndianRupee, Save } from "lucide-react";

interface RewardSettingsProps {
  rewardConfig: RewardConfig;
  products?: Product[];
  onUpdateRewardConfig: (updates: Partial<RewardConfig>) => Promise<void>;
}

const QUANTITY_PRESETS = ["250g", "500g", "1 kg", "1 Pack"];

export default function RewardSettings({
  rewardConfig,
  products = [],
  onUpdateRewardConfig,
}: RewardSettingsProps) {
  const [enabled, setEnabled] = useState(rewardConfig.enabled);
  const [orderInterval, setOrderInterval] = useState(rewardConfig.orderInterval || 5);
  const [title, setTitle] = useState(rewardConfig.title);
  const [description, setDescription] = useState(rewardConfig.description);
  const [discountType, setDiscountType] = useState<RewardConfig["discountType"]>(rewardConfig.discountType);
  const [discountValue, setDiscountValue] = useState(rewardConfig.discountValue);
  const [rewardItemId, setRewardItemId] = useState(rewardConfig.rewardItemId || "");
  const [rewardItemName, setRewardItemName] = useState(rewardConfig.rewardItemName || "");
  const [rewardItemQuantity, setRewardItemQuantity] = useState(rewardConfig.rewardItemQuantity || "500g");
  const [rewardItemImage, setRewardItemImage] = useState(rewardConfig.rewardItemImage || "");
  const [offerBadge, setOfferBadge] = useState(rewardConfig.offerBadge || "");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isItemReward = discountType === "free_item";
  const selectedCatalogProduct = products.find((p) => p.id === rewardItemId);

  const handleRewardTypeChange = (nextType: RewardConfig["discountType"]) => {
    setValidationError(null);
    setDiscountType(nextType);
    if (nextType === "free_item") {
      if (!rewardItemId && !rewardItemName && products.length > 0) {
        const defaultProd = products[0];
        setRewardItemId(defaultProd.id);
        setRewardItemName(defaultProd.name);
        setRewardItemImage(defaultProd.image || "");
      }
      if (!rewardItemQuantity) {
        setRewardItemQuantity("500g");
      }
      if (!offerBadge || offerBadge.includes("% OFF") || offerBadge.includes("₹")) {
        const itemLabel = rewardItemName || (products[0]?.name ?? "Seafood Gift");
        setOfferBadge(`FREE ${rewardItemQuantity || "500g"} ${itemLabel}`);
      }
    } else if (nextType === "percentage") {
      const val = discountValue > 0 ? discountValue : 15;
      setDiscountValue(val);
      if (!offerBadge || offerBadge.startsWith("FREE ") || offerBadge.includes("₹")) {
        setOfferBadge(`${val}% OFF • ${orderInterval}th Order Reward`);
      }
    } else if (nextType === "flat") {
      const val = discountValue > 0 ? discountValue : 150;
      setDiscountValue(val);
      if (!offerBadge || offerBadge.startsWith("FREE ") || offerBadge.includes("% OFF")) {
        setOfferBadge(`₹${val} OFF • ${orderInterval}th Order Reward`);
      }
    }
  };

  const handleCatalogItemSelect = (selectedId: string) => {
    setValidationError(null);
    if (selectedId === "__custom__") {
      setRewardItemId("");
      setRewardItemImage("");
      return;
    }
    const prod = products.find((p) => p.id === selectedId);
    if (prod) {
      setRewardItemId(prod.id);
      setRewardItemName(prod.name);
      setRewardItemImage(prod.image || "");
      if (!offerBadge || offerBadge.startsWith("FREE ")) {
        setOfferBadge(`FREE ${rewardItemQuantity || "500g"} ${prod.name}`);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (isItemReward && !rewardItemName.trim()) {
      setValidationError("Please choose a catalog item or enter a reward item name.");
      return;
    }

    setSaving(true);
    setSavedNotice(false);
    try {
      const cleanQty = rewardItemQuantity.trim();
      const cleanItemName = rewardItemName.trim();
      const autoDescription =
        description.trim() ||
        (isItemReward
          ? `Congratulations! You unlocked a complimentary ${cleanQty ? `${cleanQty} ` : ""}${cleanItemName} with your ${orderInterval}th order.`
          : "Reward unlocked for your milestone order.");

      await onUpdateRewardConfig({
        enabled,
        orderInterval: Math.max(1, Number(orderInterval) || 5),
        title: title.trim() || `${orderInterval}th Order Loyalty Reward`,
        description: autoDescription,
        discountType,
        discountValue: isItemReward ? 0 : Math.max(0, Number(discountValue) || 0),
        rewardItemId: isItemReward ? rewardItemId : "",
        rewardItemName: isItemReward ? cleanItemName : "",
        rewardItemQuantity: isItemReward ? cleanQty : "",
        rewardItemImage: isItemReward ? (selectedCatalogProduct?.image || rewardItemImage) : "",
        offerBadge: offerBadge.trim(),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const previewImage = selectedCatalogProduct?.image || rewardItemImage;

  return (
    <div className="reward-settings-view" style={{ marginTop: "2.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ width: 44, height: 44, borderRadius: "12px", background: "rgba(255,255,255,0.92)", display: "flex", alignItems: "center", justifyContent: "center", color: "#0284c7" }}>
            <Award size={24} />
          </div>
          <div>
            <h2 className="admin-page-title" style={{ fontSize: "1.6rem", fontWeight: 900, color: "#ffffff" }}>
              Loyalty Reward Settings
            </h2>
            <p className="admin-page-subtitle" style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.88)" }}>
              Offer either a discount (% or ₹) or any complimentary seafood item on every qualifying milestone order.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="glass-card"
        style={{
          background: "rgba(255, 255, 255, 0.96)",
          borderRadius: "18px",
          border: "1px solid rgba(255, 255, 255, 0.85)",
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.12)",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        {/* Status Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.15rem", background: "#f8fafc", borderRadius: "12px", border: "1px solid #e2e8f0", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: "1rem", color: "#0f172a" }}>
              Enable Milestone Order Reward
            </div>
            <div style={{ fontSize: "0.82rem", color: "#64748b", marginTop: "2px" }}>
              When active, every {orderInterval}th order receives this discount or complimentary item automatically.
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
            <span style={{ fontWeight: 800, fontSize: "0.85rem", color: enabled ? "#059669" : "#dc2626" }}>
              {enabled ? "Active" : "Disabled"}
            </span>
          </div>
        </div>

        {/* Reward Mode Selector Cards */}
        <div>
          <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.5rem" }}>
            Choose Reward Type
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.75rem" }}>
            {[
              {
                id: "percentage" as const,
                label: "Percentage Discount",
                hint: "e.g. 15% OFF catch total",
                icon: Percent,
              },
              {
                id: "flat" as const,
                label: "Flat Discount (₹)",
                hint: "e.g. ₹200 OFF order bill",
                icon: IndianRupee,
              },
              {
                id: "free_item" as const,
                label: "Free Seafood Item",
                hint: "Any item from catalog or custom",
                icon: Gift,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = discountType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRewardTypeChange(opt.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.85rem 1rem",
                    borderRadius: "12px",
                    border: active ? "2px solid #0284c7" : "1px solid #cbd5e1",
                    background: active ? "#f0f9ff" : "#ffffff",
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "10px",
                      background: active ? "#0284c7" : "#f1f5f9",
                      color: active ? "#ffffff" : "#475569",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: "0.88rem", color: active ? "#0c4a6e" : "#0f172a" }}>
                      {opt.label}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "1px" }}>
                      {opt.hint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title + Badge + Interval */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.35rem" }}>
              Reward Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 5th Order Loyalty Reward"
              className="input-control"
            />
          </div>

          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.35rem" }}>
              Short Offer Badge
            </label>
            <input
              type="text"
              value={offerBadge}
              onChange={(e) => setOfferBadge(e.target.value)}
              placeholder={isItemReward ? "e.g. FREE 500g Prawns" : "e.g. 15% OFF • 5th Order"}
              className="input-control"
            />
          </div>

          <div>
            <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.35rem" }}>
              Order Interval (Default: 5)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              required
              value={orderInterval}
              onChange={(e) => setOrderInterval(Math.max(1, parseInt(e.target.value, 10) || 5))}
              className="input-control"
            />
          </div>
        </div>

        {/* Conditional Configuration: Discount Value OR Free Item Picker */}
        {!isItemReward ? (
          <div style={{ background: "#f8fafc", padding: "1rem 1.15rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
            <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.35rem" }}>
              {discountType === "percentage" ? "Discount Percentage (%)" : "Flat Discount Amount (₹ INR)"}
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", maxWidth: "320px" }}>
              <input
                type="number"
                min={1}
                max={discountType === "percentage" ? 100 : undefined}
                step="1"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))}
                className="input-control"
              />
              <span style={{ fontWeight: 900, color: "#0284c7", whiteSpace: "nowrap" }}>
                {discountType === "percentage" ? "% OFF" : "₹ OFF"}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ background: "#fffbeb", padding: "1.15rem", borderRadius: "14px", border: "1px solid #fde68a", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 900, fontSize: "0.95rem", color: "#92400e" }}>
              <Gift size={18} /> Complimentary Reward Item Configuration
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#78350f", display: "block", marginBottom: "0.35rem" }}>
                  Pick Any Catalog Item (or Custom)
                </label>
                <select
                  value={rewardItemId || "__custom__"}
                  onChange={(e) => handleCatalogItemSelect(e.target.value)}
                  className="input-control"
                  style={{ background: "#ffffff" }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{Math.round(p.pricePerKg * USD_TO_INR)}/kg)
                    </option>
                  ))}
                  <option value="__custom__">Custom Item (Enter Name Manually)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#78350f", display: "block", marginBottom: "0.35rem" }}>
                  Reward Item Name *
                </label>
                <input
                  type="text"
                  required
                  value={rewardItemName}
                  onChange={(e) => setRewardItemName(e.target.value)}
                  placeholder="e.g. Jumbo Tiger Prawns or Dry Nethallu"
                  className="input-control"
                  style={{ background: "#ffffff" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#78350f", display: "block", marginBottom: "0.35rem" }}>
                  Reward Quantity / Weight
                </label>
                <input
                  type="text"
                  value={rewardItemQuantity}
                  onChange={(e) => setRewardItemQuantity(e.target.value)}
                  placeholder="e.g. 500g, 1 kg, 1 Pack"
                  className="input-control"
                  style={{ background: "#ffffff" }}
                />
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginTop: "0.45rem" }}>
                  {QUANTITY_PRESETS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setRewardItemQuantity(q)}
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "0.2rem 0.55rem",
                        borderRadius: "9999px",
                        border: rewardItemQuantity === q ? "1px solid #d97706" : "1px solid #fcd34d",
                        background: rewardItemQuantity === q ? "#f59e0b" : "#ffffff",
                        color: rewardItemQuantity === q ? "#ffffff" : "#92400e",
                        cursor: "pointer",
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {rewardItemName && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.65rem 0.85rem", background: "#ffffff", borderRadius: "10px", border: "1px solid #fde68a" }}>
                <div style={{ width: 42, height: 42, borderRadius: "10px", background: "#fef3c7", overflow: "hidden", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {previewImage ? (
                    <Image src={previewImage} alt={rewardItemName} fill style={{ objectFit: "cover" }} sizes="42px" unoptimized />
                  ) : (
                    <Fish size={20} color="#d97706" />
                  )}
                </div>
                <div style={{ fontSize: "0.84rem", color: "#78350f" }}>
                  <div style={{ fontWeight: 900 }}>
                    Free Gift: {rewardItemQuantity ? `${rewardItemQuantity} ` : ""}{rewardItemName}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "#b45309" }}>
                    Included complimentary on every {orderInterval}th qualifying order (₹0 added to bill).
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Description / Customer Thank-You Alert */}
        <div>
          <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a", display: "block", marginBottom: "0.35rem" }}>
            Reward Offer Details / Thank-You Alert Message
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isItemReward
                ? "e.g. Congratulations! You unlocked a complimentary 500g Jumbo Tiger Prawns pack with your 5th order!"
                : "Message shown to the user when their milestone order unlocks this reward..."
            }
            className="input-control"
          />
        </div>

        {/* Live Customer Preview */}
        <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "12px", padding: "0.95rem 1.15rem" }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", color: "#0284c7", marginBottom: "4px" }}>
            Customer Thank-You Board Preview (Every {orderInterval}th Order)
          </div>
          <div style={{ fontWeight: 900, fontSize: "0.98rem", color: "#0c4a6e" }}>
            {title || "Loyalty Reward"}{" "}
            {offerBadge ? <span style={{ fontSize: "0.78rem", color: "#0284c7", marginLeft: "6px" }}>({offerBadge})</span> : null}
          </div>
          {isItemReward && rewardItemName ? (
            <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#b45309", marginTop: "3px" }}>
              Complimentary Item: {rewardItemQuantity ? `${rewardItemQuantity} ` : ""}{rewardItemName}
            </div>
          ) : (
            <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#059669", marginTop: "3px" }}>
              Discount Applied: {discountType === "percentage" ? `${discountValue}% OFF catch total` : `₹${discountValue} OFF order`}
            </div>
          )}
          <div style={{ fontSize: "0.84rem", color: "#0369a1", marginTop: "3px" }}>
            {description}
          </div>
        </div>

        {validationError && (
          <div style={{ color: "#dc2626", fontWeight: 800, fontSize: "0.85rem" }}>
            {validationError}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", paddingTop: "0.5rem", borderTop: "1px solid #e2e8f0" }}>
          <div>
            {savedNotice && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#059669", fontWeight: 800, fontSize: "0.88rem" }}>
                <Check size={16} /> Reward settings saved and live for upcoming qualifying orders!
              </span>
            )}
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={16} />
            {saving ? "Saving Settings..." : "Save Reward Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
