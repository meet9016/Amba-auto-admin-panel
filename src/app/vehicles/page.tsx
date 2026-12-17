"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { adminFetch, uploadAdminFile } from "@/lib/api";
import { formatPrice, resolveMediaUrl } from "@/lib/format";
import { Vehicle, VehicleDocument, VehicleImage } from "@/types";

const emptyVehicleForm = {
  type: "CAR" as "CAR" | "BIKE",
  title: "",
  brand: "",
  model: "",
  variant: "",
  year: 2023,
  price: 500000,
  mileageKm: 10000,
  fuelType: "PETROL" as Vehicle["fuelType"],
  transmission: "MANUAL" as Vehicle["transmission"],
  engineCc: 1197,
  color: "",
  ownersCount: 1,
  registrationNumber: "",
  registrationCity: "",
  description: "",
  highlightsText: "",
  specsText: "BodyType: Hatchback\nInsurance: Comprehensive",
  status: "AVAILABLE" as Vehicle["status"],
  isPublished: true,
  isFeatured: false,
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyVehicleForm);
  const [images, setImages] = useState<VehicleImage[]>([]);
  const [documents, setDocuments] = useState<VehicleDocument[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newDoc, setNewDoc] = useState<VehicleDocument>({
    docType: "RC",
    title: "",
    fileUrl: "",
    isVerified: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set("type", typeFilter);
      if (search.trim()) params.set("q", search.trim());
      const res = await adminFetch<Vehicle[]>(`/admin/vehicles?${params.toString()}`);
      setVehicles(res);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyVehicleForm);
    setImages([]);
    setDocuments([]);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingId(v.id);
    setForm({
      type: v.type,
      title: v.title,
      brand: v.brand,
      model: v.model,
      variant: v.variant || "",
      year: v.year,
      price: v.price,
      mileageKm: v.mileageKm,
      fuelType: v.fuelType,
      transmission: v.transmission,
      engineCc: v.engineCc || 0,
      color: v.color,
      ownersCount: v.ownersCount,
      registrationNumber: v.registrationNumber,
      registrationCity: v.registrationCity,
      description: v.description,
      highlightsText: (v.highlights || []).join(", "),
      specsText: Object.entries(v.specifications || {})
        .map(([k, val]) => `${k}: ${val}`)
        .join("\n"),
      status: v.status,
      isPublished: v.isPublished,
      isFeatured: v.isFeatured,
    });
    setImages(v.images || []);
    setDocuments(v.documents || []);
    setError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadAdminFile(file, "vehicles");
      setImages((prev) => [
        ...prev,
        { url: uploaded.fileUrl, isPrimary: prev.length === 0, sortOrder: prev.length },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadAdminFile(file, "documents");
      setNewDoc((prev) => ({
        ...prev,
        title: prev.title || uploaded.originalName,
        fileUrl: uploaded.fileUrl,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Document upload failed");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const specs: Record<string, string> = {};
      form.specsText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((line) => {
          const idx = line.indexOf(":");
          if (idx > 0) {
            specs[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
          }
        });

      const payload = {
        type: form.type,
        title: form.title,
        brand: form.brand,
        model: form.model,
        variant: form.variant || undefined,
        year: Number(form.year),
        price: Number(form.price),
        mileageKm: Number(form.mileageKm),
        fuelType: form.fuelType,
        transmission: form.transmission,
        engineCc: form.engineCc ? Number(form.engineCc) : null,
        color: form.color,
        ownersCount: Number(form.ownersCount),
        registrationNumber: form.registrationNumber,
        registrationCity: form.registrationCity,
        description: form.description,
        highlights: form.highlightsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        specifications: specs,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        ...(editingId ? { status: form.status } : {}),
        images: images.map((img, i) => ({
          url: img.url,
          isPrimary: img.isPrimary,
          sortOrder: i,
        })),
        documents: documents.map((d) => ({
          docType: d.docType,
          title: d.title,
          fileUrl: d.fileUrl,
          isVerified: d.isVerified,
        })),
      };

      if (editingId) {
        await adminFetch(`/admin/vehicles/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch("/admin/vehicles", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save vehicle");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (v: Vehicle) => {
    await adminFetch(`/admin/vehicles/${v.id}/publish`, {
      method: "PATCH",
      body: JSON.stringify({ isPublished: !v.isPublished }),
    });
    loadVehicles();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this vehicle permanently?")) return;
    try {
      await adminFetch(`/admin/vehicles/${id}`, { method: "DELETE" });
      loadVehicles();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Cannot delete vehicle");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Cars &amp; Bikes Inventory
          </h1>
          <p className="text-xs text-slate-500">
            Manage vehicles, images, specifications, documents, prices, and publish status.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Car / Bike
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, brand, registration..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
        >
          <option value="">All Types</option>
          <option value="CAR">Cars Only</option>
          <option value="BIKE">Bikes Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Docs</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-xs text-slate-400">
                  Loading inventory...
                </td>
              </tr>
            ) : (
              vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveMediaUrl(v.images?.[0]?.url)}
                        alt=""
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{v.title}</p>
                        <p className="text-xs text-slate-500">
                          {v.code} • {v.registrationNumber} • {v.registrationCity}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{v.type}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {formatPrice(v.price)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {v.documents?.length ?? 0} docs
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      {v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => togglePublish(v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        v.isPublished
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {v.isPublished ? (
                        <>
                          <Eye className="h-3 w-3" /> Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" /> Draft
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(v)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                        title="Edit"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(v.id)}
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Vehicle Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Vehicle & Assets" : "Add New Car or Bike"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Vehicle Type *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as "CAR" | "BIKE" })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="CAR">Car</option>
                    <option value="BIKE">Bike</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Listing Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., 2022 Hyundai Creta SX Turbo"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Brand *
                  </label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Model *
                  </label>
                  <input
                    required
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Variant
                  </label>
                  <input
                    value={form.variant}
                    onChange={(e) => setForm({ ...form, variant: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Year *
                  </label>
                  <input
                    type="number"
                    required
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Asking Price (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Mileage (KM) *
                  </label>
                  <input
                    type="number"
                    required
                    value={form.mileageKm}
                    onChange={(e) =>
                      setForm({ ...form, mileageKm: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Fuel Type *
                  </label>
                  <select
                    value={form.fuelType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        fuelType: e.target.value as Vehicle["fuelType"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="PETROL">Petrol</option>
                    <option value="DIESEL">Diesel</option>
                    <option value="ELECTRIC">Electric</option>
                    <option value="CNG">CNG</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Transmission *
                  </label>
                  <select
                    value={form.transmission}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        transmission: e.target.value as Vehicle["transmission"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="MANUAL">Manual</option>
                    <option value="AUTOMATIC">Automatic</option>
                    <option value="CVT">CVT</option>
                    <option value="DCT">DCT</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Engine CC
                  </label>
                  <input
                    type="number"
                    value={form.engineCc}
                    onChange={(e) =>
                      setForm({ ...form, engineCc: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Color *
                  </label>
                  <input
                    required
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Registration Number *
                  </label>
                  <input
                    required
                    value={form.registrationNumber}
                    onChange={(e) =>
                      setForm({ ...form, registrationNumber: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Registration City *
                  </label>
                  <input
                    required
                    value={form.registrationCity}
                    onChange={(e) =>
                      setForm({ ...form, registrationCity: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Description *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Specifications (Key: Value per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.specsText}
                    onChange={(e) => setForm({ ...form, specsText: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Highlights (comma-separated)
                </label>
                <input
                  value={form.highlightsText}
                  onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                  placeholder="Sunroof, ABS, Single Owner, Service History"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {/* Images Manager */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700">
                  <ImagePlus className="h-4 w-4 text-blue-600" />
                  Vehicle Images ({images.length})
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Paste image URL or upload file..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImageUrl.trim()) return;
                      setImages((prev) => [
                        ...prev,
                        {
                          url: newImageUrl.trim(),
                          isPrimary: prev.length === 0,
                          sortOrder: prev.length,
                        },
                      ]);
                      setNewImageUrl("");
                    }}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Add URL
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
                {images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {images.map((img, i) => (
                      <div key={i} className="relative h-20 w-28 overflow-hidden rounded-xl border border-slate-200">
                        <img
                          src={resolveMediaUrl(img.url)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages(images.filter((_, idx) => idx !== i))
                          }
                          className="absolute right-1 top-1 rounded-full bg-rose-600 p-1 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Documents Manager */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700">
                  <FileText className="h-4 w-4 text-emerald-600" />
                  Vehicle Documents ({documents.length})
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <select
                    value={newDoc.docType}
                    onChange={(e) =>
                      setNewDoc({
                        ...newDoc,
                        docType: e.target.value as VehicleDocument["docType"],
                      })
                    }
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="RC">RC</option>
                    <option value="INSURANCE">Insurance</option>
                    <option value="PUC">PUC</option>
                    <option value="SERVICE_HISTORY">Service History</option>
                    <option value="INSPECTION">Inspection Report</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <input
                    value={newDoc.title}
                    onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                    placeholder="Document title"
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  />
                  <input
                    value={newDoc.fileUrl}
                    onChange={(e) => setNewDoc({ ...newDoc, fileUrl: e.target.value })}
                    placeholder="Document URL or upload"
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium">
                      File
                      <input type="file" className="hidden" onChange={handleDocUpload} />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newDoc.title || !newDoc.fileUrl) return;
                        setDocuments((prev) => [...prev, newDoc]);
                        setNewDoc({
                          docType: "RC",
                          title: "",
                          fileUrl: "",
                          isVerified: true,
                        });
                      }}
                      className="flex-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white"
                    >
                      Add Doc
                    </button>
                  </div>
                </div>
                {documents.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {documents.map((d, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          [{d.docType}] {d.title}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDocuments(documents.filter((_, idx) => idx !== i))
                          }
                          className="text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm({ ...form, isPublished: e.target.checked })
                    }
                  />
                  Publish to Customer Website
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm({ ...form, isFeatured: e.target.checked })
                    }
                  />
                  Featured on Homepage
                </label>
                {editingId && (
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as Vehicle["status"],
                      })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="BOOKED">BOOKED</option>
                    <option value="IN_AUCTION">IN_AUCTION</option>
                    <option value="SOLD">SOLD</option>
                    <option value="HANDED_OVER">HANDED_OVER</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                )}
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
