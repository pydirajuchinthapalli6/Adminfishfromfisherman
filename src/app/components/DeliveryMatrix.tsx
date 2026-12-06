"use client";

import React, { useState } from "react";
import Image from "next/image";
import { DeliveryArea, GlobalDeliveryPricingConfig, formatINRRaw } from "../types";
import { MapPin, Save, Compass, Calculator, Check, Plus, Pencil, Trash2, X, Scissors, PackageCheck } from "lucide-react";

interface DeliveryMatrixProps {
  deliveryAreas: DeliveryArea[];
  pricingConfig: GlobalDeliveryPricingConfig;
  onUpdateDeliveryConfig: (pricingConfigUpdates: Partial<GlobalDeliveryPricingConfig>) => Promise<void>;
  onUpdateZone: (zoneId: string, updates: Partial<DeliveryArea>) => Promise<void>;
  onAddZone: (newZone: Omit<DeliveryArea, "id">) => Promise<void>;
  onDeleteZone: (zoneId: string) => Promise<void>;
}

export default function DeliveryMatrix({
  deliveryAreas,
  pricingConfig,
  onUpdateDeliveryConfig,
  onUpdateZone,
  onAddZone,
  onDeleteZone,
}: DeliveryMatrixProps) {
  const [baseFee, setBaseFee] = useState<number>(pricingConfig.baseFee || 0);
  const [perKmFee, setPerKmFee] = useState<number>(pricingConfig.perKmFee || 10);
  const [minFreeDelivery, setMinFreeDelivery] = useState<number>(pricingConfig.minimumOrderValueFreeDelivery || 1500);

  // Weight Slabs State (x kg = y rupees)
  const [weightSlabKg, setWeightSlabKg] = useState<number>(pricingConfig.weightSlabKg || 2);
  const [cuttingFeePerSlab, setCuttingFeePerSlab] = useState<number>(pricingConfig.cuttingFeePerSlab || 20);
  const [packagingIceFeePerSlab, setPackagingIceFeePerSlab] = useState<number>(pricingConfig.packagingIceFeePerSlab || 40);
  const [packagingNormalFeePerSlab, setPackagingNormalFeePerSlab] = useState<number>(pricingConfig.packagingNormalFeePerSlab || 20);

  const [savingConfig, setSavingConfig] = useState(false);

  // Live calculator test state
  const [testDistance, setTestDistance] = useState<number>(2);
  const [testWeightKg, setTestWeightKg] = useState<number>(3.5);

  // Add Area Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState("");
  const [addDistance, setAddDistance] = useState<number>(5);
  const [addFee, setAddFee] = useState<number>(50);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Quick Add Area inline form state
  const [quickName, setQuickName] = useState("");
  const [quickDistance, setQuickDistance] = useState<number | "">(5);
  const [quickFee, setQuickFee] = useState<number>(50);
  const [submittingQuick, setSubmittingQuick] = useState(false);
  const [quickSuccessMsg, setQuickSuccessMsg] = useState("");

  const handleQuickDistanceChange = (distVal: number | "") => {
    setQuickDistance(distVal);
    if (distVal !== "") {
      setQuickFee(Math.round(distVal * perKmFee));
    } else {
      setQuickFee(0);
    }
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || quickDistance === "" || Number(quickDistance) < 0) return;
    setSubmittingQuick(true);
    try {
      const distNum = Number(quickDistance);
      const feeNum = Math.round(distNum * perKmFee);
      await onAddZone({
        name: quickName.trim(),
        distanceKm: distNum,
        fee: feeNum,
        perKmRate: perKmFee,
      });
      setQuickSuccessMsg(`Successfully added area "${quickName.trim()}" (${distNum} KM, ₹${feeNum})!`);
      setQuickName("");
      setQuickDistance(5);
      setQuickFee(Math.round(5 * perKmFee));
      setTimeout(() => setQuickSuccessMsg(""), 4000);
    } finally {
      setSubmittingQuick(false);
    }
  };

  // Edit Area Modal State
  const [editingZone, setEditingZone] = useState<DeliveryArea | null>(null);
  const [editName, setEditName] = useState("");
  const [editDistance, setEditDistance] = useState<number>(0);
  const [editFee, setEditFee] = useState<number>(0);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const handleSaveGlobalConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onUpdateDeliveryConfig({
        baseFee: Number(baseFee),
        perKmFee: Number(perKmFee),
        minimumOrderValueFreeDelivery: Number(minFreeDelivery),
        weightSlabKg: Number(weightSlabKg),
        cuttingFeePerSlab: Number(cuttingFeePerSlab),
        packagingIceFeePerSlab: Number(packagingIceFeePerSlab),
        packagingNormalFeePerSlab: Number(packagingNormalFeePerSlab),
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleApplyPresetRate = async (rate: number) => {
    setPerKmFee(rate);
    setSavingConfig(true);
    try {
      await onUpdateDeliveryConfig({
        baseFee: Number(baseFee),
        perKmFee: rate,
        minimumOrderValueFreeDelivery: Number(minFreeDelivery),
        weightSlabKg: Number(weightSlabKg),
        cuttingFeePerSlab: Number(cuttingFeePerSlab),
        packagingIceFeePerSlab: Number(packagingIceFeePerSlab),
        packagingNormalFeePerSlab: Number(packagingNormalFeePerSlab),
      });
    } finally {
      setSavingConfig(false);
    }
  };

  // Add Area Submission
  const handleAddDistanceChange = (dist: number) => {
    setAddDistance(dist);
    setAddFee(Math.round(dist * perKmFee));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim()) return;
    setSubmittingAdd(true);
    try {
      await onAddZone({
        name: addName.trim(),
        distanceKm: Number(addDistance),
        fee: Number(addFee),
        perKmRate: perKmFee,
      });
      setShowAddModal(false);
      setAddName("");
      setAddDistance(5);
      setAddFee(50);
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Edit Area Submission
  const handleStartEdit = (zone: DeliveryArea) => {
    setEditingZone(zone);
    setEditName(zone.name);
    setEditDistance(zone.distanceKm);
    setEditFee(zone.fee);
  };

  const handleEditDistanceChange = (dist: number) => {
    setEditDistance(dist);
    if (!editingZone?.isBaseZone) {
      setEditFee(Math.round(dist * perKmFee));
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZone || !editName.trim()) return;
    setSubmittingEdit(true);
    try {
      await onUpdateZone(editingZone.id, {
        name: editName.trim(),
        distanceKm: Number(editDistance),
        fee: editingZone.isBaseZone ? 0 : Number(editFee),
      });
      setEditingZone(null);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDelete = async (zone: DeliveryArea) => {
    if (zone.isBaseZone) {
      alert("Base Zone (Fishing Harbour Depot) cannot be deleted.");
      return;
    }
    if (window.confirm(`Are you sure you want to remove delivery area "${zone.name}"?`)) {
      await onDeleteZone(zone.id);
    }
  };

  // Calculate live test fee
  const calculatedTestFee = baseFee > 0
    ? Math.max(baseFee, Math.round(testDistance * perKmFee))
    : Math.round(testDistance * perKmFee);

  // Calculate live weight slab test fee
  const testSlabs = testWeightKg > 0
    ? (testWeightKg % weightSlabKg === 0 ? Math.floor(testWeightKg / weightSlabKg) : Math.floor(testWeightKg / weightSlabKg) + 1)
    : 0;
  const testCuttingFee = testSlabs * cuttingFeePerSlab;
  const testIceFee = testSlabs * packagingIceFeePerSlab;
  const testNormalFee = testSlabs * packagingNormalFeePerSlab;

  return (
    <div className="delivery-matrix-view">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
            <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={40} height={40} style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }} />
          </div>
          <div>
            <h2 className="admin-page-title" style={{ fontSize: "1.6rem", fontWeight: 900, color: "#ffffff" }}>Delivery Zone &amp; Distance Pricing Matrix</h2>
            <p className="admin-page-subtitle" style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.85)" }}>
              Manage Visakhapatnam popular areas with driving distance from Fishing Harbour Depot (Origin).
            </p>
          </div>
        </div>

        <button
          className="btn-primary"
          onClick={() => setShowAddModal(true)}
          style={{
            background: "linear-gradient(135deg, #0284c7, #0369a1)",
            boxShadow: "0 4px 14px rgba(2, 132, 199, 0.3)",
            fontSize: "0.95rem",
            fontWeight: 800,
            padding: "0.65rem 1.2rem",
          }}
        >
          <Plus size={18} /> Add New Delivery Area
        </button>
      </div>

      {/* Global Rate Config & Live Calculator (Restores Original Side-by-Side Layout) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: "1.5rem", marginBottom: "1.75rem" }}>
        {/* Rate Settings Form */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Compass size={22} className="text-amber-500" />
              Per-Kilometer Distance Rate (Fishing Harbour Origin)
            </h3>

            <form onSubmit={handleSaveGlobalConfig} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block", color: "#475569" }}>
                  Per-Kilometer Charge (₹ / KM)
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span style={{ fontWeight: 900, fontSize: "1.1rem" }}>₹</span>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={perKmFee}
                    onChange={(e) => setPerKmFee(parseFloat(e.target.value) || 0)}
                    className="input-control"
                    style={{ fontSize: "1.1rem", fontWeight: 800 }}
                  />
                </div>
                <div style={{ fontSize: "0.78rem", color: "#0284c7", marginTop: "0.3rem", fontWeight: 700 }}>
                  1 KM = ₹{perKmFee} • 5 KM = ₹{perKmFee * 5} • 10 KM = ₹{perKmFee * 10} • 20 KM = ₹{perKmFee * 20}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block", color: "#475569" }}>
                  Minimum Base Charge (Optional)
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span style={{ fontWeight: 900, fontSize: "1.1rem" }}>₹</span>
                  <input
                    type="number"
                    value={baseFee}
                    onChange={(e) => setBaseFee(parseFloat(e.target.value) || 0)}
                    className="input-control"
                  />
                </div>
                <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Set to 0 for pure per-km billing (Distance × Rate).
                </div>
              </div>

              {/* Presets */}
              <div>
                <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#64748b", marginBottom: "0.4rem", textTransform: "uppercase" }}>
                  Quick Preset Rate Options:
                </div>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetRate(10)}
                    className={`btn-secondary btn-sm ${perKmFee === 10 ? "btn-primary" : ""}`}
                  >
                    ₹10 / KM (Standard)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetRate(12)}
                    className={`btn-secondary btn-sm ${perKmFee === 12 ? "btn-primary" : ""}`}
                  >
                    ₹12 / KM (Express)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetRate(15)}
                    className={`btn-secondary btn-sm ${perKmFee === 15 ? "btn-primary" : ""}`}
                  >
                    ₹15 / KM (Premium)
                  </button>
                </div>
              </div>

              <button type="submit" disabled={savingConfig} className="btn-primary" style={{ marginTop: "0.5rem", justifyContent: "center" }}>
                <Save size={16} /> {savingConfig ? "Recalculating..." : "Save Rate &amp; Update All Delivery Zones"}
              </button>
            </form>
          </div>
        </div>

        {/* Live Distance & Charge Simulator */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Calculator size={22} className="text-blue-600" />
              Distance Calculator Test (From Fishing Harbour)
            </h3>

            <div style={{ background: "#f8fafc", padding: "1.25rem", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "1.25rem" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.35rem", display: "block", color: "#334155" }}>
                Enter Delivery Distance in KM from Fishing Harbour Depot:
              </label>
              <input
                type="number"
                step="0.1"
                value={testDistance}
                onChange={(e) => setTestDistance(Math.max(0, parseFloat(e.target.value) || 0))}
                className="input-control"
                style={{ fontSize: "1.2rem", fontWeight: 900 }}
              />
            </div>

            <div style={{ background: "linear-gradient(135deg, #f0f9ff, #e0f2fe)", padding: "1.25rem", borderRadius: "16px", border: "1px solid #bae6fd" }}>
              <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
                Calculated Delivery Charge:
              </div>
              <div style={{ fontSize: "2.4rem", fontWeight: 900, color: "#0284c7", fontFamily: "var(--font-heading)" }}>
                {formatINRRaw(calculatedTestFee)}
              </div>
              <div style={{ fontSize: "0.82rem", color: "#0369a1", fontWeight: 700, marginTop: "0.25rem" }}>
                Formula: {testDistance} KM × ₹{perKmFee}/KM {baseFee > 0 ? `+ ₹${baseFee} base` : ''} = ₹{calculatedTestFee}
              </div>
            </div>
          </div>

          <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Check size={16} className="text-emerald-600" /> Depot Origin: Fishing Harbour Depot, Visakhapatnam
          </div>
        </div>
      </div>

      {/* ROW 2: Full-Width Premium Processing & Packaging Weight Slabs Configuration Container */}
      <div className="glass-card" style={{ marginBottom: "2.25rem", background: "linear-gradient(145deg, rgba(255,255,255,0.96), rgba(240,249,255,0.93))", border: "1.5px solid rgba(14,165,233,0.3)", boxShadow: "0 16px 36px rgba(14,165,233,0.08)", borderRadius: "20px", padding: "1.75rem" }}>
        {/* Card Header with Badges */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem", borderBottom: "1px solid #e2e8f0", paddingBottom: "1.2rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.3rem" }}>
              <div style={{ width: 40, height: 40, borderRadius: "12px", background: "linear-gradient(135deg, #10b981, #059669)", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", boxShadow: "0 4px 14px rgba(16,185,129,0.35)" }}>
                <Scissors size={20} />
              </div>
              <h3 style={{ fontSize: "1.35rem", fontWeight: 900, color: "#0f172a", fontFamily: "var(--font-heading)" }}>
                Processing &amp; Packaging Weight Slabs Configuration <span style={{ color: "#0284c7" }}>({weightSlabKg} Kg = Slabs)</span>
              </h3>
            </div>
            <p style={{ fontSize: "0.88rem", color: "#64748b", fontWeight: 500 }}>
              Configure weight step size (x Kg) and per-slab charges (y ₹) for fish cutting/cleaning, thermal ice packing, and normal eco packaging.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <span style={{ padding: "0.35rem 0.85rem", borderRadius: "999px", background: "#ecfdf5", color: "#047857", fontWeight: 800, fontSize: "0.82rem", border: "1px solid #a7f3d0", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
              <PackageCheck size={14} /> Formula: Math.ceil(z / x) × y
            </span>
          </div>
        </div>

        {/* 4-Column Settings Grid */}
        <form onSubmit={handleSaveGlobalConfig} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
            
            {/* Input 1: Weight Slab Step Size */}
            <div style={{ background: "#ffffff", padding: "1.1rem", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#334155", marginBottom: "0.4rem", display: "block" }}>
                Weight Slab Step Size (x Kg)
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={weightSlabKg}
                  onChange={(e) => setWeightSlabKg(parseFloat(e.target.value) || 2)}
                  className="input-control"
                  style={{ fontSize: "1.2rem", fontWeight: 900, color: "#0f172a", background: "#f8fafc", borderColor: "#cbd5e1" }}
                />
                <span style={{ fontWeight: 900, color: "#0284c7", background: "#e0f2fe", padding: "0.5rem 0.8rem", borderRadius: "10px", fontSize: "0.9rem" }}>KG</span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#64748b", marginTop: "0.4rem", fontWeight: 600 }}>
                1 Slab = every {weightSlabKg} Kg (e.g. 1–{weightSlabKg}kg = 1 slab, {weightSlabKg + 0.5}–{weightSlabKg * 2}kg = 2 slabs).
              </div>
            </div>

            {/* Input 2: Cutting & Cleaning Price */}
            <div style={{ background: "#ffffff", padding: "1.1rem", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#d97706", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Scissors size={15} /> Cutting &amp; Cleaning Rate (y ₹)
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontWeight: 900, fontSize: "1.2rem", color: "#d97706", background: "#fffbeb", padding: "0.5rem 0.85rem", borderRadius: "10px" }}>₹</span>
                <input
                  type="number"
                  required
                  value={cuttingFeePerSlab}
                  onChange={(e) => setCuttingFeePerSlab(parseFloat(e.target.value) || 0)}
                  className="input-control"
                  style={{ fontSize: "1.2rem", fontWeight: 900, color: "#0f172a", background: "#f8fafc", borderColor: "#fef3c7" }}
                />
              </div>
              <div style={{ fontSize: "0.76rem", color: "#b45309", marginTop: "0.4rem", fontWeight: 600 }}>
                ₹{cuttingFeePerSlab} for every {weightSlabKg} Kg slab cut.
              </div>
            </div>

            {/* Input 3: Thermal Ice Packaging Rate */}
            <div style={{ background: "#ffffff", padding: "1.1rem", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0284c7", marginBottom: "0.4rem", display: "block" }}>
                Thermal Ice Packaging Rate (y ₹)
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontWeight: 900, fontSize: "1.2rem", color: "#0284c7", background: "#e0f2fe", padding: "0.5rem 0.85rem", borderRadius: "10px" }}>₹</span>
                <input
                  type="number"
                  required
                  value={packagingIceFeePerSlab}
                  onChange={(e) => setPackagingIceFeePerSlab(parseFloat(e.target.value) || 0)}
                  className="input-control"
                  style={{ fontSize: "1.2rem", fontWeight: 900, color: "#0f172a", background: "#f8fafc", borderColor: "#bae6fd" }}
                />
              </div>
              <div style={{ fontSize: "0.76rem", color: "#0369a1", marginTop: "0.4rem", fontWeight: 600 }}>
                ₹{packagingIceFeePerSlab} for every {weightSlabKg} Kg slab packed in ice.
              </div>
            </div>

            {/* Input 4: Normal Eco Packaging Rate */}
            <div style={{ background: "#ffffff", padding: "1.1rem", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 800, color: "#475569", marginBottom: "0.4rem", display: "block" }}>
                Normal Eco Packaging Rate (y ₹)
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontWeight: 900, fontSize: "1.2rem", color: "#475569", background: "#f1f5f9", padding: "0.5rem 0.85rem", borderRadius: "10px" }}>₹</span>
                <input
                  type="number"
                  required
                  value={packagingNormalFeePerSlab}
                  onChange={(e) => setPackagingNormalFeePerSlab(parseFloat(e.target.value) || 0)}
                  className="input-control"
                  style={{ fontSize: "1.2rem", fontWeight: 900, color: "#0f172a", background: "#f8fafc", borderColor: "#cbd5e1" }}
                />
              </div>
              <div style={{ fontSize: "0.76rem", color: "#64748b", marginTop: "0.4rem", fontWeight: 600 }}>
                ₹{packagingNormalFeePerSlab} for every {weightSlabKg} Kg slab eco-packed.
              </div>
            </div>

          </div>

          {/* Weight Slab Test Calculator Card (Styled exactly like Distance Calculator Test) */}
          <div style={{ background: "#ffffff", padding: "1.35rem", borderRadius: "18px", border: "1px solid #e2e8f0", boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.1rem", flexWrap: "wrap", gap: "0.75rem" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Calculator size={20} className="text-emerald-600" />
                Weight Slab Price Calculator Test (Processing &amp; Packaging)
              </h4>

              {/* Quick Presets */}
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#64748b" }}>Quick Presets:</span>
                {[1, 2, 3.5, 5, 7.5].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setTestWeightKg(w)}
                    className={`btn-secondary btn-sm ${testWeightKg === w ? "btn-primary" : ""}`}
                    style={{ padding: "0.25rem 0.6rem", fontSize: "0.78rem", fontWeight: 800 }}
                  >
                    {w} Kg
                  </button>
                ))}
              </div>
            </div>

            {/* Input Box (Matching Distance Calculator Test Input) */}
            <div style={{ background: "#f8fafc", padding: "1.25rem", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "1.25rem" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.4rem", display: "block", color: "#334155" }}>
                Enter Fish Quantity in KG to Test Slab Calculation:
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={testWeightKg}
                  onChange={(e) => setTestWeightKg(Math.max(0.1, parseFloat(e.target.value) || 1))}
                  className="input-control"
                  style={{ fontSize: "1.2rem", fontWeight: 900 }}
                />
                <span style={{ fontWeight: 900, color: "#0284c7", background: "#e0f2fe", padding: "0.65rem 1rem", borderRadius: "10px", fontSize: "0.95rem" }}>
                  KG
                </span>
              </div>
            </div>

            {/* Output Display Card (Matching Distance Calculator Test Result Box) */}
            <div style={{ background: "linear-gradient(135deg, #f0fdf4, #e0f2fe)", padding: "1.25rem", borderRadius: "16px", border: "1px solid #a7f3d0" }}>
              <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#047857", textTransform: "uppercase" }}>
                Calculated Processing &amp; Packaging Fees for {testWeightKg} KG Order:
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem", marginTop: "0.85rem", marginBottom: "0.85rem" }}>
                {/* Cutting Fee */}
                <div style={{ background: "#ffffff", padding: "1rem 1.1rem", borderRadius: "14px", border: "1px solid #fef3c7", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#d97706" }}>🔪 Cutting Charge:</div>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color: "#b45309", fontFamily: "var(--font-heading)" }}>₹{testCuttingFee}</div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600, marginTop: "0.2rem" }}>
                    {testSlabs} {testSlabs === 1 ? "Slab" : "Slabs"} ({weightSlabKg} Kg each) × ₹{cuttingFeePerSlab}
                  </div>
                </div>

                {/* Thermal Ice Packaging Fee */}
                <div style={{ background: "#ffffff", padding: "1rem 1.1rem", borderRadius: "14px", border: "1px solid #bae6fd", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#0284c7" }}>🧊 Thermal Ice Pack Charge:</div>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color: "#0369a1", fontFamily: "var(--font-heading)" }}>₹{testIceFee}</div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600, marginTop: "0.2rem" }}>
                    {testSlabs} {testSlabs === 1 ? "Slab" : "Slabs"} ({weightSlabKg} Kg each) × ₹{packagingIceFeePerSlab}
                  </div>
                </div>

                {/* Normal Eco Packaging Fee */}
                <div style={{ background: "#ffffff", padding: "1rem 1.1rem", borderRadius: "14px", border: "1px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#475569" }}>📦 Normal Eco Pack Charge:</div>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color: "#334155", fontFamily: "var(--font-heading)" }}>₹{testNormalFee}</div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600, marginTop: "0.2rem" }}>
                    {testSlabs} {testSlabs === 1 ? "Slab" : "Slabs"} ({weightSlabKg} Kg each) × ₹{packagingNormalFeePerSlab}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: "0.84rem", color: "#0369a1", fontWeight: 700, background: "rgba(255,255,255,0.85)", padding: "0.75rem 1rem", borderRadius: "12px", border: "1px solid #bae6fd", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Check size={16} className="text-emerald-600" />
                <span>
                  <strong>Explanation:</strong> Ordering <strong>{testWeightKg} KG</strong> requires <strong>{testSlabs} {testSlabs === 1 ? "Weight Slab" : "Weight Slabs"}</strong> of {weightSlabKg} KG. (Formula: Math.ceil({testWeightKg} ÷ {weightSlabKg}) = {testSlabs} {testSlabs === 1 ? "Slab" : "Slabs"}).
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="submit"
              disabled={savingConfig}
              className="btn-primary"
              style={{
                background: "linear-gradient(135deg, #10b981, #059669)",
                boxShadow: "0 4px 14px rgba(16, 185, 129, 0.35)",
                fontSize: "1rem",
                fontWeight: 900,
                padding: "0.75rem 1.75rem",
              }}
            >
              <Save size={18} /> {savingConfig ? "Saving Config..." : "Save Slab Pricing & Weight Settings"}
            </button>
          </div>
        </form>
      </div>

      {/* ROW 3: Quick Add New Delivery Area & Distance Card */}
      <div className="glass-card" style={{ marginBottom: "1.75rem", background: "#ffffff", border: "1.5px solid #0284c7", borderRadius: "18px", padding: "1.35rem", boxShadow: "0 10px 25px rgba(2, 132, 199, 0.08)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 900, color: "#0f172a", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <MapPin size={22} className="text-blue-600" />
              Add New Delivery Area &amp; Distance
            </h3>
            <p style={{ fontSize: "0.84rem", color: "#64748b", margin: 0 }}>
              Enter area / landmark name and driving distance in KM to dynamically calculate delivery fee and expand coverage.
            </p>
          </div>
          {quickSuccessMsg && (
            <div style={{ background: "#ecfdf5", color: "#047857", padding: "0.4rem 0.85rem", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 800, border: "1px solid #a7f3d0", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Check size={16} /> {quickSuccessMsg}
            </div>
          )}
        </div>

        <form onSubmit={handleQuickAddSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", alignItems: "end" }}>
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#334155", marginBottom: "0.35rem", display: "block" }}>
              Delivery Area / Landmark Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tagarapuvalasa, Steel Plant, Gajuwaka"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              className="input-control"
              style={{ fontSize: "0.95rem", fontWeight: 700 }}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#334155", marginBottom: "0.35rem", display: "block" }}>
              Distance from Fishing Harbour (KM) *
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                placeholder="Distance in KM"
                value={quickDistance}
                onChange={(e) => handleQuickDistanceChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
                className="input-control"
                style={{ fontSize: "0.95rem", fontWeight: 800 }}
              />
              <span style={{ fontWeight: 800, color: "#0284c7", background: "#e0f2fe", padding: "0.5rem 0.75rem", borderRadius: "10px", fontSize: "0.85rem" }}>
                KM
              </span>
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 800, color: "#334155", marginBottom: "0.35rem", display: "block" }}>
              Auto-Calculated Delivery Fee
            </label>
            <div style={{ background: "#f8fafc", padding: "0.55rem 0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 700 }}>
                {quickDistance !== "" ? `${quickDistance} KM × ₹${perKmFee}` : "Enter distance"}
              </span>
              <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "#0284c7" }}>
                {formatINRRaw(quickFee)}
              </span>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={submittingQuick || !quickName.trim()}
              className="btn-primary"
              style={{
                width: "100%",
                background: "linear-gradient(135deg, #0284c7, #0369a1)",
                padding: "0.65rem 1rem",
                fontWeight: 800,
                fontSize: "0.92rem",
                boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)",
              }}
            >
              <Plus size={18} /> {submittingQuick ? "Adding Area..." : "Save & Add Delivery Area"}
            </button>
          </div>
        </form>
      </div>

      {/* Delivery Zone Table Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
        <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#ffffff", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          Active Delivery Zones ({deliveryAreas.length} Total Areas)
        </h3>
        <span style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.85)", fontWeight: 600 }}>
          Sorted automatically by driving distance from origin depot
        </span>
      </div>

      {/* Delivery Zone Table (Desktop) */}
      <div className="admin-desktop-only">
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Vizag Delivery Area / Landmark</th>
              <th>Driving Distance from Fishing Harbour (KM)</th>
              <th>Per-KM Rate</th>
              <th>Total Delivery Fee (₹)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {deliveryAreas.map((area) => (
              <tr key={area.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <MapPin size={20} className={area.isBaseZone ? "text-emerald-600" : "text-blue-600"} />
                    <span style={{ fontWeight: 900, color: "#0f172a", fontSize: "0.98rem" }}>{area.name}</span>
                    {area.isBaseZone && (
                      <span className="badge" style={{ background: "#ecfdf5", color: "#047857" }}>
                        Fishing Harbour Base Depot
                      </span>
                    )}
                  </div>
                </td>

                <td>
                  <span style={{ fontWeight: 800, fontSize: "1rem", color: "#0369a1" }}>{area.distanceKm} km</span>
                </td>

                <td>
                  <span style={{ fontWeight: 800, color: "#64748b" }}>
                    {area.distanceKm === 0 ? "Free Base" : `₹${pricingConfig.perKmFee} / km`}
                  </span>
                </td>

                <td>
                  <span style={{ fontWeight: 900, fontSize: "1.15rem", color: "#0066fe" }}>
                    {formatINRRaw(area.fee)}
                  </span>
                </td>

                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => handleStartEdit(area)}
                      title="Edit Area Name &amp; Distance"
                      style={{ padding: "0.35rem 0.65rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
                    >
                      <Pencil size={13} /> Edit
                    </button>

                    {!area.isBaseZone && (
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleDelete(area)}
                        title="Delete Delivery Area"
                        style={{ padding: "0.35rem 0.65rem", color: "#dc2626", borderColor: "#fecaca" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>

      {/* Delivery Zone Cards (Phone Interface) */}
      <div className="admin-mobile-only">
        {deliveryAreas.map((area) => (
          <div key={area.id} className="admin-mobile-card">
            <div className="admin-mobile-card-row">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <MapPin size={18} className={area.isBaseZone ? "text-emerald-600" : "text-blue-600"} />
                <span style={{ fontWeight: 900, color: "#0f172a", fontSize: "1rem" }}>{area.name}</span>
              </div>
              <span style={{ fontWeight: 900, fontSize: "1.1rem", color: "#0066fe" }}>
                {formatINRRaw(area.fee)}
              </span>
            </div>

            {area.isBaseZone && (
              <span className="badge" style={{ alignSelf: "flex-start", background: "#ecfdf5", color: "#047857" }}>
                Fishing Harbour Base Depot
              </span>
            )}

            <div className="admin-mobile-card-row" style={{ fontSize: "0.84rem", color: "#475569", background: "#f8fafc", padding: "0.55rem 0.75rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <span>Distance: <strong style={{ color: "#0369a1" }}>{area.distanceKm} km</strong></span>
              <span>Rate: <strong>{area.distanceKm === 0 ? "Free Base" : `₹${pricingConfig.perKmFee}/km`}</strong></span>
            </div>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="btn-secondary btn-sm"
                onClick={() => handleStartEdit(area)}
                style={{ flex: 1, justifyContent: "center" }}
              >
                <Pencil size={13} /> Edit Zone
              </button>
              {!area.isBaseZone && (
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => handleDelete(area)}
                  style={{ color: "#dc2626", borderColor: "#fecaca" }}
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ADD DELIVERY AREA MODAL */}
      {showAddModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: "480px" }}>
            <div className="modal-header">
              <h3><Plus size={20} style={{ display: "inline", verticalAlign: "middle", marginRight: "0.4rem" }} /> Add New Vizag Delivery Area</h3>
              <button onClick={() => setShowAddModal(false)} className="modal-close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="input-label">Vizag Area / Landmark Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lawson's Bay Colony, Siripuram, IT Hill"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="input-control"
                />
              </div>

              <div>
                <label className="input-label">Driving Distance from Fishing Harbour (KM)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={addDistance}
                  onChange={(e) => handleAddDistanceChange(parseFloat(e.target.value) || 0)}
                  className="input-control"
                />
              </div>

              <div>
                <label className="input-label">Delivery Fee (INR ₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={addFee}
                  onChange={(e) => setAddFee(parseFloat(e.target.value) || 0)}
                  className="input-control"
                />
                <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.2rem", display: "block" }}>
                  Auto-calculated based on {addDistance} KM × ₹{perKmFee}/KM. You can override if needed.
                </span>
              </div>

              <div className="modal-footer" style={{ marginTop: "0.5rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={submittingAdd} className="btn-primary">
                  {submittingAdd ? "Adding..." : "Save Delivery Area"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DELIVERY AREA MODAL */}
      {editingZone && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: "480px" }}>
            <div className="modal-header">
              <h3><Pencil size={20} style={{ display: "inline", verticalAlign: "middle", marginRight: "0.4rem" }} /> Edit Delivery Area</h3>
              <button onClick={() => setEditingZone(null)} className="modal-close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="input-label">Area / Landmark Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input-control"
                  disabled={editingZone.isBaseZone}
                />
              </div>

              <div>
                <label className="input-label">Driving Distance from Fishing Harbour (KM)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={editDistance}
                  onChange={(e) => handleEditDistanceChange(parseFloat(e.target.value) || 0)}
                  className="input-control"
                  disabled={editingZone.isBaseZone}
                />
              </div>

              <div>
                <label className="input-label">Delivery Fee (INR ₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editFee}
                  onChange={(e) => setEditFee(parseFloat(e.target.value) || 0)}
                  className="input-control"
                  disabled={editingZone.isBaseZone}
                />
                {!editingZone.isBaseZone && (
                  <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.2rem", display: "block" }}>
                    Calculated as {editDistance} KM × ₹{perKmFee}/KM.
                  </span>
                )}
              </div>

              <div className="modal-footer" style={{ marginTop: "0.5rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setEditingZone(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={submittingEdit} className="btn-primary">
                  {submittingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
