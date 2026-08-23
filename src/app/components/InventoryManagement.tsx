"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Product, formatINR, formatINRRaw, USD_TO_INR } from "../types";
import { Plus, Sparkles, Trash2, Fish, Pencil, Upload, Link as LinkIcon, Check, X, Image as ImageIcon } from "lucide-react";

interface InventoryManagementProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, "id" | "updatedAt">) => Promise<void>;
  onUpdateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

const PRESET_IMAGES = [
  { label: "Yellowfin Tuna", value: "/images/tuna.png" },
  { label: "Atlantic Salmon", value: "/images/salmon.png" },
  { label: "Red Snapper", value: "/images/snapper.png" },
  { label: "Jumbo Prawns", value: "/images/prawns.png" },
  { label: "Pacific Cod", value: "/images/cod.png" },
  { label: "Generic Fish", value: "/images/fish.png" },
];

export default function InventoryManagement({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}: InventoryManagementProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New item form state (Prices stored & edited in Indian Rupees ₹)
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [pricePerKgINR, setPricePerKgINR] = useState<number>(1500);
  const [stockKg, setStockKg] = useState<number>(25);
  const [isInStock, setIsInStock] = useState(true);
  const [isTodaysSpecial, setIsTodaysSpecial] = useState(false);
  const [category, setCategory] = useState<Product["category"]>("fish");
  const [image, setImage] = useState("/images/fish.png");
  const [imageSourceMode, setImageSourceMode] = useState<"preset" | "file" | "url">("preset");
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Edit item form state (Prices stored & edited in Indian Rupees ₹)
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPricePerKgINR, setEditPricePerKgINR] = useState<number>(0);
  const [editStockKg, setEditStockKg] = useState<number>(0);
  const [editIsInStock, setEditIsInStock] = useState(true);
  const [editIsTodaysSpecial, setEditIsTodaysSpecial] = useState(false);
  const [editCategory, setEditCategory] = useState<Product["category"]>("fish");
  const [editImage, setEditImage] = useState("");
  const [editImageSourceMode, setEditImageSourceMode] = useState<"preset" | "file" | "url">("preset");
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Inline table quick editing state
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlinePriceINR, setInlinePriceINR] = useState<number>(0);
  const [inlineStock, setInlineStock] = useState<number>(0);
  const [savingInline, setSavingInline] = useState(false);

  const resetAddForm = () => {
    setName("");
    setDescription("");
    setPricePerKgINR(1500);
    setStockKg(25);
    setIsInStock(true);
    setIsTodaysSpecial(false);
    setCategory("fish");
    setImage("/images/fish.png");
    setImageSourceMode("preset");
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditDescription(product.description || "");
    setEditPricePerKgINR(Math.round(product.pricePerKg * USD_TO_INR));
    setEditStockKg(product.stockKg);
    setEditIsInStock(product.isInStock);
    setEditIsTodaysSpecial(product.isTodaysSpecial);
    setEditCategory(product.category);
    setEditImage(product.image || "/images/fish.png");

    const imgUrl = product.image || "";
    if (imgUrl.startsWith("data:")) {
      setEditImageSourceMode("file");
    } else if (imgUrl.startsWith("http://") || imgUrl.startsWith("https://")) {
      setEditImageSourceMode("url");
    } else {
      setEditImageSourceMode("preset");
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setImageState: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setImageState(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmittingAdd(true);
    try {
      await onAddProduct({
        name,
        description,
        pricePerKg: Number(pricePerKgINR) / USD_TO_INR,
        stockKg: Number(stockKg),
        isInStock,
        isTodaysSpecial,
        category,
        image,
      });
      setShowAddModal(false);
      resetAddForm();
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editName.trim()) return;
    setSubmittingEdit(true);
    try {
      await onUpdateProduct(editingProduct.id, {
        name: editName,
        description: editDescription,
        pricePerKg: Number(editPricePerKgINR) / USD_TO_INR,
        stockKg: Number(editStockKg),
        isInStock: editIsInStock,
        isTodaysSpecial: editIsTodaysSpecial,
        category: editCategory,
        image: editImage,
      });
      setEditingProduct(null);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleStartInlineEdit = (product: Product) => {
    setInlineEditingId(product.id);
    setInlinePriceINR(Math.round(product.pricePerKg * USD_TO_INR));
    setInlineStock(product.stockKg);
  };

  const handleSaveInlineEdit = async (id: string) => {
    setSavingInline(true);
    try {
      const stock = Number(inlineStock);
      await onUpdateProduct(id, {
        pricePerKg: Number(inlinePriceINR) / USD_TO_INR,
        stockKg: stock,
        isInStock: stock > 0,
      });
      setInlineEditingId(null);
    } finally {
      setSavingInline(false);
    }
  };

  const handleToggleStock = async (product: Product) => {
    await onUpdateProduct(product.id, { isInStock: !product.isInStock });
  };

  const handleToggleTodaysSpecial = async (product: Product) => {
    await onUpdateProduct(product.id, { isTodaysSpecial: !product.isTodaysSpecial });
  };

  const renderImagePicker = (
    currentImage: string,
    setCurrentImage: (val: string) => void,
    mode: "preset" | "file" | "url",
    setMode: (mode: "preset" | "file" | "url") => void
  ) => (
    <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
      <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.5rem", display: "block", color: "#0f172a" }}>
        Product Image &amp; Thumbnail
      </label>

      {/* Mode Selector Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.85rem" }}>
        <button
          type="button"
          onClick={() => setMode("preset")}
          className={`btn-sm ${mode === "preset" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.78rem", padding: "0.35rem 0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
        >
          <ImageIcon size={13} /> Select Preset
        </button>
        <button
          type="button"
          onClick={() => setMode("file")}
          className={`btn-sm ${mode === "file" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.78rem", padding: "0.35rem 0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
        >
          <Upload size={13} /> Upload File
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`btn-sm ${mode === "url" ? "btn-primary" : "btn-secondary"}`}
          style={{ fontSize: "0.78rem", padding: "0.35rem 0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
        >
          <LinkIcon size={13} /> Web Image URL
        </button>
      </div>

      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
        {/* Preview Thumbnail */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "12px",
            background: "#ffffff",
            border: "2px dashed #0284c7",
            overflow: "hidden",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {currentImage ? (
            <Image
              src={currentImage}
              alt="Preview"
              width={60}
              height={60}
              style={{ objectFit: "cover" }}
              unoptimized
            />
          ) : (
            <Fish size={24} className="text-blue-600" />
          )}
        </div>

        {/* Input Control dependent on mode */}
        <div style={{ flex: 1 }}>
          {mode === "preset" && (
            <select
              value={PRESET_IMAGES.some((p) => p.value === currentImage) ? currentImage : "/images/fish.png"}
              onChange={(e) => setCurrentImage(e.target.value)}
              className="input-control"
            >
              {PRESET_IMAGES.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label} ({preset.value})
                </option>
              ))}
            </select>
          )}

          {mode === "file" && (
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, setCurrentImage)}
                className="input-control"
                style={{ padding: "0.4rem" }}
              />
              <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block", marginTop: "0.2rem" }}>
                Select an image file (PNG, JPG, WEBP) from your computer.
              </span>
            </div>
          )}

          {mode === "url" && (
            <div>
              <input
                type="url"
                placeholder="https://example.com/fish-photo.jpg"
                value={currentImage.startsWith("data:") ? "" : currentImage}
                onChange={(e) => setCurrentImage(e.target.value)}
                className="input-control"
              />
              <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block", marginTop: "0.2rem" }}>
                Enter direct image URL from web.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="inventory-view">
      {/* Header Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ width: 44, height: 44, borderRadius: "12px", background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center", padding: "6px" }}>
            <Image src="/images/fish.png" alt="Fish Logo" width={34} height={34} style={{ objectFit: "contain" }} />
          </div>
          <div>
            <h2 style={{ fontSize: "1.6rem", fontWeight: 900, color: "#ffffff" }}>Inventory &amp; Store Catalog</h2>
            <p style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.85)" }}>
              Add new fish items, change price per KG (in ₹ INR), stock quantity &amp; images, and manage Today&apos;s Special features.
            </p>
          </div>
        </div>

        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} /> Add New Fish Item
        </button>
      </div>

      {/* Catalog Table */}
      <div className="admin-table-wrapper" style={{ marginBottom: "2rem" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Fish Item &amp; Product Image</th>
              <th>Price per KG</th>
              <th>Stock (KG)</th>
              <th>Availability Toggle</th>
              <th>Today&apos;s Special (Homepage)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const isInline = inlineEditingId === product.id;

              return (
                <tr key={product.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: "14px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          overflow: "hidden",
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            width={48}
                            height={48}
                            style={{ objectFit: "cover" }}
                            unoptimized
                          />
                        ) : (
                          <Fish size={24} className="text-blue-600" />
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: "1rem", color: "#0f172a" }}>
                          {product.name}
                          <span
                            style={{
                              marginLeft: "0.5rem",
                              fontSize: "0.72rem",
                              padding: "0.15rem 0.45rem",
                              borderRadius: "6px",
                              background: "#e0f2fe",
                              color: "#0369a1",
                              fontWeight: 700,
                              textTransform: "uppercase",
                            }}
                          >
                            {product.category}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "#64748b", maxWidth: "280px" }}>
                          {product.description}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Price per KG with Quick Edit in INR */}
                  <td>
                    {isInline ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <span style={{ fontSize: "0.9rem", fontWeight: 900, color: "#0284c7" }}>₹</span>
                        <input
                          type="number"
                          step="1"
                          value={inlinePriceINR || ""}
                          onChange={(e) => setInlinePriceINR(parseFloat(e.target.value) || 0)}
                          style={{
                            width: "90px",
                            padding: "0.25rem 0.4rem",
                            borderRadius: "6px",
                            border: "2px solid #0284c7",
                            fontWeight: 800,
                            fontSize: "0.9rem",
                          }}
                        />
                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>/kg</span>
                      </div>
                    ) : (
                      <div>
                        <span style={{ fontWeight: 900, fontSize: "1.05rem", color: "#0f172a" }}>
                          {formatINR(product.pricePerKg)}
                        </span>
                        <span style={{ fontSize: "0.78rem", color: "#64748b" }}> / kg</span>
                      </div>
                    )}
                  </td>

                  {/* Stock KG with Quick Edit */}
                  <td>
                    {isInline ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <input
                          type="number"
                          value={inlineStock}
                          onChange={(e) => setInlineStock(parseFloat(e.target.value) || 0)}
                          style={{
                            width: "70px",
                            padding: "0.25rem 0.4rem",
                            borderRadius: "6px",
                            border: "2px solid #0284c7",
                            fontWeight: 800,
                            fontSize: "0.9rem",
                          }}
                        />
                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>kg</span>
                      </div>
                    ) : (
                      <span style={{ fontWeight: 800, color: product.stockKg < 10 ? "#dc2626" : "#0f172a" }}>
                        {product.stockKg} kg
                      </span>
                    )}
                  </td>

                  {/* Availability Toggle */}
                  <td>
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={product.isInStock}
                        onChange={() => handleToggleStock(product)}
                      />
                      <span className="toggle-slider" />
                    </label>
                    <div style={{ fontSize: "0.78rem", fontWeight: 800, marginTop: "0.25rem", color: product.isInStock ? "#059669" : "#dc2626" }}>
                      {product.isInStock ? "In Stock" : "Out of Stock"}
                    </div>
                  </td>

                  {/* Today's Special Toggle */}
                  <td>
                    <button
                      onClick={() => handleToggleTodaysSpecial(product)}
                      className={`btn-sm ${product.isTodaysSpecial ? "btn-primary" : "btn-secondary"}`}
                      style={{
                        background: product.isTodaysSpecial ? "linear-gradient(135deg, #fb8500, #ffb703)" : undefined,
                        color: product.isTodaysSpecial ? "#000" : undefined,
                        fontWeight: 900,
                      }}
                    >
                      <Sparkles size={14} />
                      {product.isTodaysSpecial ? "Featured Special" : "Mark as Special"}
                    </button>
                  </td>

                  {/* Actions Column */}
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      {isInline ? (
                        <>
                          <button
                            className="btn-primary btn-sm"
                            onClick={() => handleSaveInlineEdit(product.id)}
                            disabled={savingInline}
                            title="Save Quick Edit"
                            style={{ padding: "0.35rem 0.5rem" }}
                          >
                            <Check size={14} />
                          </button>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => setInlineEditingId(null)}
                            title="Cancel Quick Edit"
                            style={{ padding: "0.35rem 0.5rem" }}
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => handleStartInlineEdit(product)}
                            title="Quick Edit Price & Stock"
                            style={{ padding: "0.35rem 0.55rem" }}
                          >
                            ⚡
                          </button>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => handleOpenEditModal(product)}
                            title="Edit full item details & image"
                            style={{ color: "#0284c7" }}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => onDeleteProduct(product.id)}
                            title="Delete item"
                            style={{ color: "#dc2626" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Image src="/images/fish.png" alt="Fish Logo" width={32} height={32} />
                <h3 style={{ fontSize: "1.3rem", fontWeight: 900 }}>Add New Fish Item to Catalog</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} style={{ background: "none", fontSize: "1.3rem", border: "none", cursor: "pointer" }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Fish Item Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. King Seer Fish (Vanjaram)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-control"
                />
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Description &amp; Boat Landing Details
                </label>
                <textarea
                  rows={3}
                  placeholder="Freshly landed from deep sea boats at Jaalari Peta. Firm thick steaks."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-control"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                    Price per KG (₹ INR)
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "0.75rem", fontWeight: 900, color: "#0284c7" }}>₹</span>
                    <input
                      type="number"
                      step="1"
                      required
                      placeholder="e.g. 1500"
                      value={pricePerKgINR || ""}
                      onChange={(e) => setPricePerKgINR(parseFloat(e.target.value) || 0)}
                      className="input-control"
                      style={{ paddingLeft: "2rem" }}
                    />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#0284c7", marginTop: "0.25rem", fontWeight: 700 }}>
                    Price = {formatINRRaw(pricePerKgINR)} / kg
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                    Stock Available (KG)
                  </label>
                  <input
                    type="number"
                    required
                    value={stockKg}
                    onChange={(e) => setStockKg(parseFloat(e.target.value) || 0)}
                    className="input-control"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Product["category"])}
                  className="input-control"
                >
                  <option value="fish">Fresh Fish</option>
                  <option value="prawns">Prawns &amp; Shellfish</option>
                  <option value="crabs">Crabs</option>
                  <option value="special">Specialty Cut / Sashimi</option>
                </select>
              </div>

              {/* Image Picker */}
              {renderImagePicker(image, setImage, imageSourceMode, setImageSourceMode)}

              <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={isInStock}
                    onChange={(e) => setIsInStock(e.target.checked)}
                  />
                  Mark In-Stock Immediately
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800, color: "#d97706" }}>
                  <input
                    type="checkbox"
                    checked={isTodaysSpecial}
                    onChange={(e) => setIsTodaysSpecial(e.target.checked)}
                  />
                  Highlight as Today&apos;s Special
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={submittingAdd} className="btn-primary">
                  {submittingAdd ? "Adding..." : "Add Fish Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {editingProduct && (
        <div className="modal-overlay" onClick={() => setEditingProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Pencil size={22} className="text-blue-600" />
                <h3 style={{ fontSize: "1.3rem", fontWeight: 900 }}>Edit Fish Item Details</h3>
              </div>
              <button onClick={() => setEditingProduct(null)} style={{ background: "none", fontSize: "1.3rem", border: "none", cursor: "pointer" }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Fish Item Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input-control"
                />
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Description &amp; Catch Details
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="input-control"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                    Price per KG (₹ INR)
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "0.75rem", fontWeight: 900, color: "#0284c7" }}>₹</span>
                    <input
                      type="number"
                      step="1"
                      required
                      placeholder="e.g. 1500"
                      value={editPricePerKgINR || ""}
                      onChange={(e) => setEditPricePerKgINR(parseFloat(e.target.value) || 0)}
                      className="input-control"
                      style={{ paddingLeft: "2rem" }}
                    />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#0284c7", marginTop: "0.25rem", fontWeight: 700 }}>
                    Price = {formatINRRaw(editPricePerKgINR)} / kg
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                    Stock Available (KG)
                  </label>
                  <input
                    type="number"
                    required
                    value={editStockKg}
                    onChange={(e) => setEditStockKg(parseFloat(e.target.value) || 0)}
                    className="input-control"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as Product["category"])}
                  className="input-control"
                >
                  <option value="fish">Fresh Fish</option>
                  <option value="prawns">Prawns &amp; Shellfish</option>
                  <option value="crabs">Crabs</option>
                  <option value="special">Specialty Cut / Sashimi</option>
                </select>
              </div>

              {/* Image Picker */}
              {renderImagePicker(editImage, setEditImage, editImageSourceMode, setEditImageSourceMode)}

              <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={editIsInStock}
                    onChange={(e) => setEditIsInStock(e.target.checked)}
                  />
                  In Stock
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800, color: "#d97706" }}>
                  <input
                    type="checkbox"
                    checked={editIsTodaysSpecial}
                    onChange={(e) => setEditIsTodaysSpecial(e.target.checked)}
                  />
                  Today&apos;s Special Feature
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={submittingEdit} className="btn-primary">
                  {submittingEdit ? "Saving Changes..." : "Save Product Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
