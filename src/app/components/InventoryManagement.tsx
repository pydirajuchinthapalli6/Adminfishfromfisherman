"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  Product,
  ProductCategory,
  ProductRecipe,
  ProductRecipeStep,
  USERPAGE_CATEGORIES,
  normalizeCategoryId,
  formatINR,
  formatINRRaw,
  USD_TO_INR,
} from "../types";
import {
  Plus,
  Sparkles,
  Trash2,
  Fish,
  Pencil,
  Upload,
  Link as LinkIcon,
  Check,
  X,
  Image as ImageIcon,
  Video,
  FileText,
  ChefHat,
  Search,
} from "lucide-react";

interface InventoryManagementProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, "id" | "updatedAt">) => Promise<void>;
  onUpdateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  instagramUrl?: string;
  onSaveInstagramUrl?: (url: string) => Promise<string>;
}

const PRESET_IMAGES = [
  { label: "Fresh Yellowfin Tuna", value: "/images/tuna.png" },
  { label: "Atlantic Salmon Fillet", value: "/images/salmon.png" },
  { label: "Red Snapper", value: "/images/snapper.png" },
  { label: "Seer Fish / Vanjaram", value: "/images/seer-fish.jpg" },
  { label: "Silver Pomfret", value: "/images/pomfret.jpg" },
  { label: "Coastal Sardines", value: "/images/sardines.jpg" },
  { label: "Jumbo Tiger Prawns", value: "/images/prawns.png" },
  { label: "Butterfly Prawns", value: "/images/butterfly-prawns.jpg" },
  { label: "Dry Prawns (Endu Royyalu)", value: "/images/dry-prawns.jpg" },
  { label: "Pacific Cod Fillet", value: "/images/cod.png" },
  { label: "Blue Swimmer Crab", value: "/images/crabs.jpg" },
  { label: "Mud Crab Halved", value: "/images/mud-crab.jpg" },
  { label: "Freshwater Rohu", value: "/images/freshwater-fish.jpg" },
  { label: "Freshwater Catla Steaks", value: "/images/freshwater-steaks.jpg" },
  { label: "Sun-Dried Anchovies", value: "/images/dry-fish.jpg" },
  { label: "Dry Coastal Fish Slices", value: "/images/dry-fish-mix.jpg" },
  { label: "Spiny Rock Lobster", value: "/images/lobster-whole.jpg" },
  { label: "Split Lobster Tails", value: "/images/lobster.jpg" },
  { label: "Generic Fish", value: "/images/fish.png" },
];

const CATEGORY_LABEL_MAP: Record<string, string> = {
  "fresh-catch": "Fresh Catch",
  "sea-fish": "Sea Fish",
  crabs: "Crabs",
  prawns: "Prawns",
  "dry-fish": "Dry Fish",
  "marine-fish": "Sea Fish",
  "freshwater-fish": "Sea Fish",
  "fillets-steaks": "Sea Fish",
  lobsters: "Sea Fish",
  fish: "Sea Fish",
  special: "Sea Fish",
};

interface ProductFormState {
  name: string;
  tag: string;
  description: string;
  matter: string;
  pricePerKgINR: number;
  isInStock: boolean;
  isTodaysSpecial: boolean;
  category: ProductCategory;
  image: string;
  imageSourceMode: "preset" | "file" | "url";
  videoUrl: string;
  videoSourceMode: "none" | "file" | "url";
  hasCustomRecipe: boolean;
  dishTitle: string;
  prepTime: string;
  cookTime: string;
  bestFor: string;
  ingredientsText: string;
  steps: ProductRecipeStep[];
}

const DEFAULT_STEPS: ProductRecipeStep[] = [
  {
    title: "Clean & Pat Dry",
    detail: "Rinse fresh pieces lightly in cool water, pat dry, and score thick cuts for even seasoning.",
    durationSec: 6,
  },
  {
    title: "Spice & Marinade",
    detail: "Rub with turmeric, red chilli, crushed garlic, salt, and lemon juice; rest 15 minutes.",
    durationSec: 7,
  },
  {
    title: "Sear or Simmer",
    detail: "Pan-sear in medium-hot oil or simmer gently in coastal masala until flaky and opaque.",
    durationSec: 8,
  },
  {
    title: "Finish & Serve",
    detail: "Top with toasted curry leaves, fresh coriander, and a squeeze of lime before serving hot.",
    durationSec: 7,
  },
];

function createEmptyFormState(): ProductFormState {
  return {
    name: "",
    tag: "",
    description: "",
    matter: "",
    pricePerKgINR: 650,
    isInStock: true,
    isTodaysSpecial: false,
    category: "sea-fish",
    image: "/images/fish.png",
    imageSourceMode: "preset",
    videoUrl: "",
    videoSourceMode: "none",
    hasCustomRecipe: false,
    dishTitle: "",
    prepTime: "10 mins",
    cookTime: "12 mins",
    bestFor: "Tawa Fry, Grill & Coastal Curry",
    ingredientsText: "Fresh Catch, Ginger-Garlic Paste, Turmeric, Red Chilli, Curry Leaves, Lemon",
    steps: DEFAULT_STEPS.map((s) => ({ ...s })),
  };
}

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const watchMatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
  if (watchMatch && watchMatch[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }
  if (trimmed.includes("youtube.com/embed/")) {
    return trimmed;
  }
  return null;
}

export default function InventoryManagement({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  instagramUrl = "",
  onSaveInstagramUrl,
}: InventoryManagementProps) {
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [activeFormTab, setActiveFormTab] = useState<"basic" | "matter" | "video">("basic");
  const [form, setForm] = useState<ProductFormState>(createEmptyFormState);
  const [submitting, setSubmitting] = useState(false);

  // Store Instagram Account Link
  const [igInput, setIgInput] = useState<string>(instagramUrl);
  const [savingIg, setSavingIg] = useState(false);
  const [igSavedMsg, setIgSavedMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setIgInput(instagramUrl);
  }, [instagramUrl]);

  const handleInstagramSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveInstagramUrl || savingIg) return;
    setSavingIg(true);
    setIgSavedMsg(null);
    try {
      const saved = await onSaveInstagramUrl(igInput);
      setIgInput(saved);
      setIgSavedMsg("Instagram link saved for userpage!");
      setTimeout(() => setIgSavedMsg(null), 3000);
    } finally {
      setSavingIg(false);
    }
  };

  // Catalog Filters
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Inline table quick editing state
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlinePriceINR, setInlinePriceINR] = useState<number>(0);
  const [savingInline, setSavingInline] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const normCat = normalizeCategoryId(p.category);
      const matchesCat =
        categoryFilter === "all"
          ? true
          : categoryFilter === "fresh-catch"
          ? p.isTodaysSpecial || normCat === "fresh-catch"
          : normCat === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.matter || "").toLowerCase().includes(q) ||
        (p.tag || "").toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, searchQuery]);

  const openAddModal = () => {
    setForm(createEmptyFormState());
    setEditingProductId(null);
    setActiveFormTab("basic");
    setModalMode("add");
  };

  const openEditModal = (product: Product) => {
    const imgUrl = product.image || "/images/fish.png";
    const imageSourceMode: "preset" | "file" | "url" = imgUrl.startsWith("data:")
      ? "file"
      : imgUrl.startsWith("http://") || imgUrl.startsWith("https://")
      ? "url"
      : "preset";

    const vUrl = product.videoUrl || "";
    const videoSourceMode: "none" | "file" | "url" = !vUrl
      ? "none"
      : vUrl.startsWith("data:")
      ? "file"
      : "url";

    const r = product.recipe;
    setForm({
      name: product.name,
      tag: product.tag || "",
      description: product.description || "",
      matter: product.matter || "",
      pricePerKgINR: Math.round(product.pricePerKg * USD_TO_INR),
      isInStock: product.isInStock,
      isTodaysSpecial: product.isTodaysSpecial,
      category: normalizeCategoryId(product.category),
      image: imgUrl,
      imageSourceMode,
      videoUrl: vUrl,
      videoSourceMode,
      hasCustomRecipe: Boolean(r),
      dishTitle: r?.dishTitle || `${product.name} Coastal Recipe`,
      prepTime: r?.prepTime || "10 mins",
      cookTime: r?.cookTime || "12 mins",
      bestFor: r?.bestFor || "Tawa Fry, Grill & Coastal Curry",
      ingredientsText: r?.ingredients?.join(", ") || "Fresh Catch, Ginger-Garlic Paste, Turmeric, Chilli, Lemon",
      steps:
        r?.steps && r.steps.length > 0
          ? r.steps.map((s) => ({ ...s }))
          : DEFAULT_STEPS.map((s) => ({ ...s })),
    });
    setEditingProductId(product.id);
    setActiveFormTab("basic");
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingProductId(null);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert("Please choose a video file under 15 MB or paste a direct video / YouTube link.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, videoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStepChange = (index: number, field: keyof ProductRecipeStep, value: string | number) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((s, idx) => (idx === index ? { ...s, [field]: value } : s)),
    }));
  };

  const handleAddStep = () => {
    setForm((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        { title: `Step ${prev.steps.length + 1}`, detail: "", durationSec: 7 },
      ],
    }));
  };

  const handleRemoveStep = (index: number) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, idx) => idx !== index),
    }));
  };

  const buildRecipePayload = (): ProductRecipe | undefined => {
    if (!form.hasCustomRecipe) return undefined;
    const ingredients = form.ingredientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedSteps = form.steps
      .filter((s) => s.title.trim() || s.detail.trim())
      .map((s) => ({
        title: s.title.trim() || "Preparation Step",
        detail: s.detail.trim() || "Cook on medium heat until fresh & tender.",
        durationSec: Math.max(3, Number(s.durationSec) || 6),
      }));

    return {
      dishTitle: form.dishTitle.trim() || `${form.name.trim()} Coastal Special`,
      prepTime: form.prepTime.trim() || "10 mins",
      cookTime: form.cookTime.trim() || "12 mins",
      bestFor: form.bestFor.trim() || "Tawa Fry & Curry",
      ingredients: ingredients.length > 0 ? ingredients : ["Fresh Catch", "Spices", "Lemon"],
      steps: cleanedSteps.length > 0 ? cleanedSteps : DEFAULT_STEPS,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const payload: Omit<Product, "id" | "updatedAt"> = {
        name: form.name.trim(),
        tag: form.tag.trim(),
        description: form.description.trim(),
        matter: form.matter.trim(),
        pricePerKg: Number(form.pricePerKgINR) / USD_TO_INR,
        isInStock: form.isInStock,
        isTodaysSpecial: form.category === "fresh-catch" ? true : form.isTodaysSpecial,
        category: form.category,
        image: form.image || "/images/fish.png",
        videoUrl: form.videoSourceMode === "none" ? "" : form.videoUrl.trim(),
        recipe: buildRecipePayload(),
      };

      if (modalMode === "edit" && editingProductId) {
        await onUpdateProduct(editingProductId, payload);
      } else {
        await onAddProduct(payload);
      }
      closeModal();
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartInlineEdit = (product: Product) => {
    setInlineEditingId(product.id);
    setInlinePriceINR(Math.round(product.pricePerKg * USD_TO_INR));
  };

  const handleSaveInlineEdit = async (id: string) => {
    setSavingInline(true);
    try {
      await onUpdateProduct(id, {
        pricePerKg: Number(inlinePriceINR) / USD_TO_INR,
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

  const youtubePreviewUrl = form.videoSourceMode === "url" ? getYouTubeEmbedUrl(form.videoUrl) : null;

  return (
    <div className="inventory-view">
      {/* Header Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
            <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={40} height={40} style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }} />
          </div>
          <div>
            <h2 className="admin-page-title" style={{ fontSize: "1.6rem", fontWeight: 900, color: "#ffffff" }}>Inventory &amp; Userpage Catalog Sync</h2>
            <p className="admin-page-subtitle" style={{ fontSize: "0.92rem", color: "rgba(255, 255, 255, 0.88)" }}>
              Manage all 5 storefront categories (Fresh Catch, Sea Fish, Crabs, Prawns, Dry Fish), prices (₹ INR), fish matter, recipe cooking steps, and videos.
            </p>
          </div>
        </div>

        <button className="btn-primary" onClick={openAddModal}>
          <Plus size={18} /> Add New Fish Item
        </button>
      </div>

      {/* Store Instagram Account Link Configuration */}
      {onSaveInstagramUrl && (
        <form
          onSubmit={handleInstagramSave}
          className="glass-card"
          style={{
            marginBottom: "1.25rem",
            padding: "0.95rem 1.2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "#0f172a", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <LinkIcon size={15} style={{ color: "#db2777" }} />
              Store Instagram Account Link (Shown in Item Recipe Modal)
            </div>
            <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
              Customers clicking any fish item will see this Instagram link instead of YouTube.
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flex: "1.3 1 300px", flexWrap: "wrap" }}>
            <input
              type="text"
              value={igInput}
              onChange={(e) => setIgInput(e.target.value)}
              placeholder="https://www.instagram.com/your_account/ or @handle"
              className="input-control"
              style={{ flex: "1 1 210px", minWidth: 0 }}
            />
            <button type="submit" className="btn-primary btn-sm" disabled={savingIg} style={{ whiteSpace: "nowrap" }}>
              {savingIg ? "Saving..." : "Save Instagram Link"}
            </button>
            {igSavedMsg && (
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#059669", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Check size={14} /> {igSavedMsg}
              </span>
            )}
          </div>
        </form>
      )}

      {/* Category Filter Pills & Search */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          {[
            { id: "all", label: `All (${products.length})` },
            ...USERPAGE_CATEGORIES,
          ].map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className="btn-sm"
                style={{
                  background: active ? "linear-gradient(135deg, #0284c7, #0369a1)" : "rgba(255, 255, 255, 0.92)",
                  color: active ? "#ffffff" : "#0f172a",
                  border: active ? "1.5px solid #38bdf8" : "1px solid rgba(255,255,255,0.6)",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div style={{ position: "relative", minWidth: 0, flex: "1 1 240px", maxWidth: "360px" }}>
          <Search size={15} style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
          <input
            type="text"
            placeholder="Search fish, matter, or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-control"
            style={{ padding: "0.5rem 0.85rem 0.5rem 2.1rem", fontSize: "0.85rem" }}
          />
        </div>
      </div>

      {/* Catalog Table (Desktop) */}
      <div className="admin-desktop-only">
      <div className="admin-table-wrapper" style={{ marginBottom: "2rem" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Fish Item, Category &amp; Media</th>
              <th>Price per KG</th>
              <th>Availability</th>
              <th>Fresh Catch Row</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "3rem 1.5rem", color: "#64748b" }}>
                  No fish items matched your filter. Click <strong>Add New Fish Item</strong> to create one.
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => {
                const isInline = inlineEditingId === product.id;
                const categoryDisplay = CATEGORY_LABEL_MAP[product.category] || "Sea Fish";

                return (
                  <tr key={product.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                        <div
                          style={{
                            width: 56,
                            height: 56,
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
                              fill
                              style={{ objectFit: "cover" }}
                              sizes="56px"
                              unoptimized
                            />
                          ) : (
                            <Fish size={24} className="text-blue-600" />
                          )}
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", fontWeight: 900, fontSize: "0.98rem", color: "#0f172a" }}>
                            <span>{product.name}</span>
                            <span
                              style={{
                                fontSize: "0.7rem",
                                padding: "0.14rem 0.45rem",
                                borderRadius: "6px",
                                background: "#e0f2fe",
                                color: "#0369a1",
                                fontWeight: 700,
                              }}
                            >
                              {categoryDisplay}
                            </span>
                            {product.tag && (
                              <span
                                style={{
                                  fontSize: "0.68rem",
                                  padding: "0.14rem 0.45rem",
                                  borderRadius: "6px",
                                  background: "#fef3c7",
                                  color: "#92400e",
                                  fontWeight: 700,
                                }}
                              >
                                {product.tag}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#475569", maxWidth: "330px", marginTop: "2px" }}>
                            {product.description}
                          </div>
                          <div style={{ display: "flex", gap: "0.4rem", marginTop: "4px", flexWrap: "wrap" }}>
                            {product.matter && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#0369a1", background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "9999px", padding: "1px 7px" }}>
                                <FileText size={10} /> Matter Added
                              </span>
                            )}
                            {product.videoUrl && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#7c3aed", background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "9999px", padding: "1px 7px" }}>
                                <Video size={10} /> Recipe Video
                              </span>
                            )}
                            {product.recipe && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#047857", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "9999px", padding: "1px 7px" }}>
                                <ChefHat size={10} /> {product.recipe.steps.length} Steps Guide
                              </span>
                            )}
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
                              width: "86px",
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
                          <span style={{ fontWeight: 900, fontSize: "1.02rem", color: "#0f172a" }}>
                            {formatINR(product.pricePerKg)}
                          </span>
                          <span style={{ fontSize: "0.78rem", color: "#64748b" }}> / kg</span>
                        </div>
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
                      <div style={{ fontSize: "0.76rem", fontWeight: 800, marginTop: "0.25rem", color: product.isInStock ? "#059669" : "#dc2626" }}>
                        {product.isInStock ? "In Stock" : "Out of Stock"}
                      </div>
                    </td>

                    {/* Fresh Catch Toggle */}
                    <td>
                      <button
                        onClick={() => handleToggleTodaysSpecial(product)}
                        className={`btn-sm ${product.isTodaysSpecial ? "btn-primary" : "btn-secondary"}`}
                        style={{
                          background: product.isTodaysSpecial ? "linear-gradient(135deg, #fb8500, #ffb703)" : undefined,
                          color: product.isTodaysSpecial ? "#000" : undefined,
                          fontWeight: 800,
                        }}
                      >
                        <Sparkles size={14} />
                        {product.isTodaysSpecial ? "In Fresh Catch" : "Add to Fresh Catch"}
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
                              style={{ padding: "0.35rem 0.55rem" }}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              className="btn-secondary btn-sm"
                              onClick={() => setInlineEditingId(null)}
                              title="Cancel Quick Edit"
                              style={{ padding: "0.35rem 0.55rem" }}
                            >
                              <X size={14} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn-secondary btn-sm"
                              onClick={() => handleStartInlineEdit(product)}
                              title="Quick Edit Price"
                              style={{ padding: "0.35rem 0.55rem", fontWeight: 800 }}
                            >
                              ₹
                            </button>
                            <button
                              className="btn-secondary btn-sm"
                              onClick={() => openEditModal(product)}
                              title="Edit fish details, matter, video & recipe"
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
              })
            )}
          </tbody>
        </table>
      </div>
      </div>

      {/* Catalog Cards (Phone Interface) */}
      <div className="admin-mobile-only">
        {filteredProducts.length === 0 ? (
          <div className="admin-mobile-card" style={{ textAlign: "center", padding: "2rem 1rem", color: "#64748b" }}>
            No fish items matched your filter. Tap <strong>Add New Fish Item</strong> to create one.
          </div>
        ) : (
          filteredProducts.map((product) => {
            const isInline = inlineEditingId === product.id;
            const categoryDisplay = CATEGORY_LABEL_MAP[product.category] || "Sea Fish";

            return (
              <div key={product.id} className="admin-mobile-card">
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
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
                        fill
                        style={{ objectFit: "cover" }}
                        sizes="60px"
                        unoptimized
                      />
                    ) : (
                      <Fish size={24} className="text-blue-600" />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 900, fontSize: "1rem", color: "#0f172a" }}>
                      {product.name}
                    </div>
                    <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginTop: "4px" }}>
                      <span style={{ fontSize: "0.7rem", padding: "0.14rem 0.45rem", borderRadius: "6px", background: "#e0f2fe", color: "#0369a1", fontWeight: 700 }}>
                        {categoryDisplay}
                      </span>
                      {product.tag && (
                        <span style={{ fontSize: "0.68rem", padding: "0.14rem 0.45rem", borderRadius: "6px", background: "#fef3c7", color: "#92400e", fontWeight: 700 }}>
                          {product.tag}
                        </span>
                      )}
                    </div>
                    {product.description && (
                      <p style={{ fontSize: "0.78rem", color: "#475569", marginTop: "4px", marginBottom: 0 }}>
                        {product.description}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  {product.matter && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#0369a1", background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "9999px", padding: "2px 8px" }}>
                      <FileText size={10} /> Matter Added
                    </span>
                  )}
                  {product.videoUrl && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#7c3aed", background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "9999px", padding: "2px 8px" }}>
                      <Video size={10} /> Recipe Video
                    </span>
                  )}
                  {product.recipe && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "0.68rem", fontWeight: 700, color: "#047857", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "9999px", padding: "2px 8px" }}>
                      <ChefHat size={10} /> {product.recipe.steps.length} Steps Guide
                    </span>
                  )}
                </div>

                <div className="admin-mobile-card-row" style={{ background: "#f8fafc", padding: "0.65rem 0.75rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                  <div>
                    <div style={{ fontSize: "0.7rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Price / KG</div>
                    {isInline ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", marginTop: "2px" }}>
                        <span style={{ fontWeight: 900, color: "#0284c7" }}>₹</span>
                        <input
                          type="number"
                          step="1"
                          value={inlinePriceINR || ""}
                          onChange={(e) => setInlinePriceINR(parseFloat(e.target.value) || 0)}
                          style={{ width: "86px", padding: "0.25rem 0.4rem", borderRadius: "6px", border: "2px solid #0284c7", fontWeight: 800, fontSize: "0.9rem" }}
                        />
                      </div>
                    ) : (
                      <div style={{ fontWeight: 900, fontSize: "1.05rem", color: "#0f172a" }}>
                        {formatINR(product.pricePerKg)} <span style={{ fontSize: "0.76rem", color: "#64748b", fontWeight: 600 }}>/ kg</span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={product.isInStock}
                        onChange={() => handleToggleStock(product)}
                      />
                      <span className="toggle-slider" />
                    </label>
                    <span style={{ fontSize: "0.78rem", fontWeight: 800, color: product.isInStock ? "#059669" : "#dc2626" }}>
                      {product.isInStock ? "In Stock" : "Out"}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                  <button
                    onClick={() => handleToggleTodaysSpecial(product)}
                    className={`btn-sm ${product.isTodaysSpecial ? "btn-primary" : "btn-secondary"}`}
                    style={{
                      flex: "1 1 140px",
                      justifyContent: "center",
                      background: product.isTodaysSpecial ? "linear-gradient(135deg, #fb8500, #ffb703)" : undefined,
                      color: product.isTodaysSpecial ? "#000" : undefined,
                      fontWeight: 800,
                    }}
                  >
                    <Sparkles size={14} />
                    {product.isTodaysSpecial ? "In Fresh Catch" : "Add Fresh Catch"}
                  </button>

                  {isInline ? (
                    <>
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => handleSaveInlineEdit(product.id)}
                        disabled={savingInline}
                      >
                        <Check size={14} /> Save
                      </button>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => setInlineEditingId(null)}
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleStartInlineEdit(product)}
                        title="Quick Edit Price"
                        style={{ fontWeight: 800 }}
                      >
                        ₹ Price
                      </button>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => openEditModal(product)}
                        style={{ color: "#0284c7" }}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => onDeleteProduct(product.id)}
                        style={{ color: "#dc2626" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Unified Add / Edit Fish Item Modal */}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "700px", maxHeight: "92vh", overflowY: "auto" }}
          >
            <div className="modal-header" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <Image src="/images/bella_ciao_circle.png" alt="Bella Ciao SeaFooods Logo" width={32} height={32} style={{ borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
                <div>
                  <h3 style={{ fontSize: "1.25rem", fontWeight: 900 }}>
                    {modalMode === "edit" ? "Edit Fish Details, Matter & Video" : "Add New Fish Item to Store"}
                  </h3>
                  <p style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                    Changes sync directly with Userpage categories, Fresh Catch row &amp; Item Details modal.
                  </p>
                </div>
              </div>
              <button onClick={closeModal} style={{ background: "none", fontSize: "1.3rem", border: "none", cursor: "pointer" }}>
                ✕
              </button>
            </div>

            {/* Editor Section Tabs */}
            <div className="admin-modal-tabs">
              {[
                { id: "basic" as const, label: "Details, Price & Photo", icon: ImageIcon },
                { id: "matter" as const, label: "Matter About Fish", icon: FileText },
                { id: "video" as const, label: "Video & How to Cook", icon: Video },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeFormTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveFormTab(t.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "0.55rem 0.65rem",
                      borderRadius: "8px",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      background: active ? "#ffffff" : "transparent",
                      color: active ? "#0284c7" : "#475569",
                      boxShadow: active ? "0 2px 6px rgba(2, 132, 199, 0.14)" : "none",
                    }}
                  >
                    <Icon size={14} /> {t.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* TAB 1: BASIC, CATEGORY, PRICING & IMAGE */}
              {activeFormTab === "basic" && (
                <>
                  <div className="admin-form-grid-hero">
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                        Fish Item Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Seer Fish / Vanjaram Steaks"
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        className="input-control"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                        Badge Tag (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Chef's Pick, Boat Fresh"
                        value={form.tag}
                        onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
                        className="input-control"
                      />
                    </div>
                  </div>

                  <div className="admin-form-grid-2">
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                        Userpage Category *
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) => {
                          const nextCat = e.target.value as ProductCategory;
                          setForm((p) => ({
                            ...p,
                            category: nextCat,
                            isTodaysSpecial: nextCat === "fresh-catch" ? true : p.isTodaysSpecial,
                          }));
                        }}
                        className="input-control"
                      >
                        {USERPAGE_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                        Price per KG (₹ INR) *
                      </label>
                      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <span style={{ position: "absolute", left: "0.75rem", fontWeight: 900, color: "#0284c7" }}>₹</span>
                        <input
                          type="number"
                          step="1"
                          required
                          value={form.pricePerKgINR || ""}
                          onChange={(e) => setForm((p) => ({ ...p, pricePerKgINR: parseFloat(e.target.value) || 0 }))}
                          className="input-control"
                          style={{ paddingLeft: "1.85rem" }}
                        />
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#0284c7", marginTop: "0.2rem", fontWeight: 700 }}>
                        {formatINRRaw(form.pricePerKgINR)} / kg
                      </div>
                    </div>
                  </div>

                  {/* Image Picker */}
                  <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.5rem", display: "block", color: "#0f172a" }}>
                      Product Image &amp; Thumbnail
                    </label>
                    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageSourceMode: "preset" }))}
                        className={`btn-sm ${form.imageSourceMode === "preset" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      >
                        <ImageIcon size={13} /> Select Preset
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageSourceMode: "file" }))}
                        className={`btn-sm ${form.imageSourceMode === "file" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      >
                        <Upload size={13} /> Upload Image File
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageSourceMode: "url" }))}
                        className={`btn-sm ${form.imageSourceMode === "url" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      >
                        <LinkIcon size={13} /> Web Image URL
                      </button>
                    </div>

                    <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                      <div style={{ width: 68, height: 68, borderRadius: "12px", background: "#ffffff", border: "2px dashed #0284c7", overflow: "hidden", position: "relative", flexShrink: 0 }}>
                        {form.image ? (
                          <Image src={form.image} alt="Preview" fill style={{ objectFit: "cover" }} sizes="68px" unoptimized />
                        ) : (
                          <Fish size={24} className="text-blue-600" />
                        )}
                      </div>
                      <div style={{ flex: 1 }}>
                        {form.imageSourceMode === "preset" && (
                          <select
                            value={PRESET_IMAGES.some((p) => p.value === form.image) ? form.image : "/images/fish.png"}
                            onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                            className="input-control"
                          >
                            {PRESET_IMAGES.map((preset) => (
                              <option key={preset.value} value={preset.value}>
                                {preset.label} ({preset.value})
                              </option>
                            ))}
                          </select>
                        )}
                        {form.imageSourceMode === "file" && (
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileUpload}
                            className="input-control"
                            style={{ padding: "0.45rem" }}
                          />
                        )}
                        {form.imageSourceMode === "url" && (
                          <input
                            type="url"
                            placeholder="https://example.com/fish-photo.jpg"
                            value={form.image.startsWith("data:") ? "" : form.image}
                            onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                            className="input-control"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800 }}>
                      <input
                        type="checkbox"
                        checked={form.isInStock}
                        onChange={(e) => setForm((p) => ({ ...p, isInStock: e.target.checked }))}
                      />
                      In Stock on Storefront
                    </label>

                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 800, color: "#d97706" }}>
                      <input
                        type="checkbox"
                        checked={form.isTodaysSpecial}
                        onChange={(e) => setForm((p) => ({ ...p, isTodaysSpecial: e.target.checked }))}
                      />
                      Show in Fresh Catch Carousel (Homepage)
                    </label>
                  </div>
                </>
              )}

              {/* TAB 2: MATTER ABOUT THE FISH */}
              {activeFormTab === "matter" && (
                <>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                      Card Short Description (Shown on Category &amp; Fresh Catch Cards)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Short 1–2 line summary shown on the product card..."
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      className="input-control"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 800, marginBottom: "0.3rem", display: "block" }}>
                      Detailed Matter About This Fish (Catch Origin, Bone Profile, Taste &amp; Cooking Notes)
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Write detailed matter about the fish — e.g., Caught off Visakhapatnam Fishing Harbour coast, firm white flesh with a single centre bone, mild sweet ocean taste, high Omega-3, ideal for tawa fry or Andhra pulusu..."
                      value={form.matter}
                      onChange={(e) => setForm((p) => ({ ...p, matter: e.target.value }))}
                      className="input-control"
                    />
                    <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block", marginTop: "0.35rem" }}>
                      Displayed in the &ldquo;About This Catch&rdquo; panel when customers click the fish card on the userpage.
                    </span>
                  </div>
                </>
              )}

              {/* TAB 3: RECIPE VIDEO & HOW-TO-COOK GUIDE */}
              {activeFormTab === "video" && (
                <>
                  <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <label style={{ fontSize: "0.85rem", fontWeight: 800, marginBottom: "0.5rem", display: "block", color: "#0f172a" }}>
                      Recipe / Catch Video (Userpage Item Details Video Player)
                    </label>
                    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, videoSourceMode: "none", videoUrl: "" }))}
                        className={`btn-sm ${form.videoSourceMode === "none" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem" }}
                      >
                        Use Step-by-Step Guide Stage
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, videoSourceMode: "file" }))}
                        className={`btn-sm ${form.videoSourceMode === "file" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      >
                        <Upload size={13} /> Upload Video (MP4 / WebM)
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, videoSourceMode: "url" }))}
                        className={`btn-sm ${form.videoSourceMode === "url" ? "btn-primary" : "btn-secondary"}`}
                        style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      >
                        <LinkIcon size={13} /> Video / Reel URL
                      </button>
                    </div>

                    {form.videoSourceMode === "file" && (
                      <div>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={handleVideoFileUpload}
                          className="input-control"
                          style={{ padding: "0.45rem" }}
                        />
                        <span style={{ fontSize: "0.74rem", color: "#64748b", display: "block", marginTop: "4px" }}>
                          Upload a cooking or filleting video clip (MP4/WebM, max 15 MB).
                        </span>
                      </div>
                    )}

                    {form.videoSourceMode === "url" && (
                      <div>
                        <input
                          type="url"
                          placeholder="https://.../recipe.mp4 or https://www.instagram.com/reel/..."
                          value={form.videoUrl.startsWith("data:") ? "" : form.videoUrl}
                          onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
                          className="input-control"
                        />
                        <span style={{ fontSize: "0.74rem", color: "#64748b", display: "block", marginTop: "4px" }}>
                          Supports direct MP4/WebM video URLs (plays inline) or Instagram reel/account links.
                        </span>
                      </div>
                    )}

                    {form.videoSourceMode !== "none" && form.videoUrl && (
                      <div style={{ marginTop: "0.85rem", borderRadius: "10px", overflow: "hidden", background: "#0f172a", aspectRatio: "16/9" }}>
                        {youtubePreviewUrl ? (
                          <iframe
                            src={youtubePreviewUrl}
                            title="Recipe Video Preview"
                            style={{ width: "100%", height: "100%", border: "none" }}
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={form.videoUrl}
                            controls
                            style={{ width: "100%", height: "100%", objectFit: "contain" }}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Custom How-to-Cook Guide Toggle & Editor */}
                  <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.86rem", fontWeight: 800, color: "#0f172a", marginBottom: form.hasCustomRecipe ? "0.85rem" : 0 }}>
                      <input
                        type="checkbox"
                        checked={form.hasCustomRecipe}
                        onChange={(e) => setForm((p) => ({ ...p, hasCustomRecipe: e.target.checked }))}
                      />
                      Customize How-to-Cook Recipe, Ingredients &amp; Steps for Userpage
                    </label>

                    {form.hasCustomRecipe && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        <div className="admin-form-grid-hero">
                          <div>
                            <label style={{ fontSize: "0.75rem", fontWeight: 700, display: "block", marginBottom: "2px" }}>Dish Title</label>
                            <input
                              type="text"
                              value={form.dishTitle}
                              onChange={(e) => setForm((p) => ({ ...p, dishTitle: e.target.value }))}
                              className="input-control"
                              style={{ padding: "0.45rem 0.65rem", fontSize: "0.84rem" }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", fontWeight: 700, display: "block", marginBottom: "2px" }}>Best For</label>
                            <input
                              type="text"
                              value={form.bestFor}
                              onChange={(e) => setForm((p) => ({ ...p, bestFor: e.target.value }))}
                              className="input-control"
                              style={{ padding: "0.45rem 0.65rem", fontSize: "0.84rem" }}
                            />
                          </div>
                        </div>

                        <div className="admin-form-grid-3">
                          <div>
                            <label style={{ fontSize: "0.75rem", fontWeight: 700, display: "block", marginBottom: "2px" }}>Prep Time</label>
                            <input
                              type="text"
                              value={form.prepTime}
                              onChange={(e) => setForm((p) => ({ ...p, prepTime: e.target.value }))}
                              className="input-control"
                              style={{ padding: "0.45rem 0.65rem", fontSize: "0.84rem" }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", fontWeight: 700, display: "block", marginBottom: "2px" }}>Cook Time</label>
                            <input
                              type="text"
                              value={form.cookTime}
                              onChange={(e) => setForm((p) => ({ ...p, cookTime: e.target.value }))}
                              className="input-control"
                              style={{ padding: "0.45rem 0.65rem", fontSize: "0.84rem" }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", fontWeight: 700, display: "block", marginBottom: "2px" }}>Ingredients (comma separated)</label>
                            <input
                              type="text"
                              value={form.ingredientsText}
                              onChange={(e) => setForm((p) => ({ ...p, ingredientsText: e.target.value }))}
                              className="input-control"
                              style={{ padding: "0.45rem 0.65rem", fontSize: "0.84rem" }}
                            />
                          </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: "0.76rem", fontWeight: 800, color: "#0369a1" }}>Cooking Steps ({form.steps.length})</span>
                            <button type="button" onClick={handleAddStep} className="btn-secondary btn-sm" style={{ padding: "0.25rem 0.6rem", fontSize: "0.74rem" }}>
                              + Add Step
                            </button>
                          </div>
                          {form.steps.map((st, idx) => (
                            <div key={idx} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.6rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                                <span style={{ fontSize: "0.74rem", fontWeight: 900, color: "#0284c7" }}>#{idx + 1}</span>
                                <input
                                  type="text"
                                  placeholder="Step title"
                                  value={st.title}
                                  onChange={(e) => handleStepChange(idx, "title", e.target.value)}
                                  className="input-control"
                                  style={{ padding: "0.35rem 0.55rem", fontSize: "0.8rem", flex: 1 }}
                                />
                                <input
                                  type="number"
                                  min={3}
                                  max={60}
                                  value={st.durationSec}
                                  onChange={(e) => handleStepChange(idx, "durationSec", parseInt(e.target.value, 10) || 6)}
                                  title="Duration (seconds)"
                                  className="input-control"
                                  style={{ padding: "0.35rem 0.45rem", fontSize: "0.8rem", width: "64px" }}
                                />
                                <span style={{ fontSize: "0.72rem", color: "#64748b" }}>sec</span>
                                {form.steps.length > 1 && (
                                  <button type="button" onClick={() => handleRemoveStep(idx)} className="btn-secondary btn-sm" style={{ padding: "0.25rem 0.45rem", color: "#dc2626" }}>
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                              <textarea
                                rows={2}
                                placeholder="Step instructions..."
                                value={st.detail}
                                onChange={(e) => handleStepChange(idx, "detail", e.target.value)}
                                className="input-control"
                                style={{ padding: "0.35rem 0.55rem", fontSize: "0.8rem" }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
                <button type="button" className="btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting
                    ? "Saving..."
                    : modalMode === "edit"
                    ? "Save Fish Changes"
                    : "Add Fish Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
