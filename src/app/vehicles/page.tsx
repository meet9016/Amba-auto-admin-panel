"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bike,
  Car,
  CheckCircle2,
  Copy,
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
import { formatPrice } from "@/lib/format";
import {
  FieldErrors,
  hasErrors,
  validatePositiveNumber,
  validateRequiredText,
} from "@/lib/validation";
import {
  ConfirmDeleteModal,
  Input,
  MediaImage,
  Pagination,
  RefreshButton,
  Select,
  Textarea,
  usePagination,
} from "@/components/ui";
import { Vehicle, VehicleDocument, VehicleImage } from "@/types";

type VehicleField =
  | "type"
  | "title"
  | "brand"
  | "model"
  | "variant"
  | "year"
  | "price"
  | "mileageKm"
  | "fuelType"
  | "transmission"
  | "engineCc"
  | "color"
  | "registrationNumber"
  | "registrationCity"
  | "description";

type VehicleTab = "CAR" | "BIKE";

const vehicleTypeOptions = [
  { value: "CAR", label: "Car" },
  { value: "BIKE", label: "Bike" },
];

const fuelTypeOptions = [
  { value: "PETROL", label: "Petrol" },
  { value: "DIESEL", label: "Diesel" },
  { value: "ELECTRIC", label: "Electric" },
  { value: "CNG", label: "CNG" },
  { value: "HYBRID", label: "Hybrid" },
];

const transmissionOptions = [
  { value: "MANUAL", label: "Manual" },
  { value: "AUTOMATIC", label: "Automatic" },
  { value: "CVT", label: "CVT" },
  { value: "DCT", label: "DCT" },
];

const docTypeOptions = [
  { value: "RC", label: "RC" },
  { value: "INSURANCE", label: "Insurance" },
  { value: "PUC", label: "PUC" },
  { value: "SERVICE_HISTORY", label: "Service History" },
  { value: "INSPECTION", label: "Inspection Report" },
  { value: "OTHER", label: "Other" },
];

const getNextAvailableDocType = (
  docs: VehicleDocument[]
): VehicleDocument["docType"] | "" => {
  const used = new Set(docs.map((d) => d.docType));
  const firstAvailable = docTypeOptions.find(
    (opt) => !used.has(opt.value as VehicleDocument["docType"])
  );
  return (firstAvailable?.value as VehicleDocument["docType"]) ?? "";
};

const vehicleStatusOptions = [
  { value: "AVAILABLE", label: "AVAILABLE" },
  { value: "BOOKED", label: "BOOKED" },
  { value: "IN_AUCTION", label: "IN_AUCTION" },
  { value: "SOLD", label: "SOLD" },
  { value: "HANDED_OVER", label: "HANDED_OVER" },
  { value: "ARCHIVED", label: "ARCHIVED" },
];

const buildListingTitle = (
  brand: string,
  model: string,
  variant: string,
  year: string
) =>
  [year, brand, model, variant]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");

const emptyVehicleForm = {
  type: "" as "" | "CAR" | "BIKE",
  title: "",
  brand: "",
  model: "",
  variant: "",
  year: "",
  price: "",
  mileageKm: "",
  fuelType: "" as "" | Vehicle["fuelType"],
  transmission: "" as "" | Vehicle["transmission"],
  engineCc: "",
  color: "",
  ownersCount: 1,
  registrationNumber: "",
  registrationCity: "",
  description: "",
  highlightsText: "",
  specsText: "",
  status: "AVAILABLE" as Vehicle["status"],
  isPublished: false,
  isFeatured: false,
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<VehicleTab>("CAR");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyVehicleForm);
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [images, setImages] = useState<VehicleImage[]>([]);
  const [documents, setDocuments] = useState<VehicleDocument[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newDoc, setNewDoc] = useState<{
    docType: VehicleDocument["docType"] | "";
    title: string;
    fileUrl: string;
    isVerified: boolean;
  }>({
    docType: "RC",
    title: "",
    fileUrl: "",
    isVerified: true,
  });
  const [saving, setSaving] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [tableError, setTableError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<VehicleField>>({});
  const [docError, setDocError] = useState<string | null>(null);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      const res = await adminFetch<Vehicle[]>(`/admin/vehicles?${params.toString()}`);
      setVehicles(res);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, saving]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyVehicleForm);
    setTitleManuallyEdited(false);
    setImages([]);
    setDocuments([]);
    setNewImageUrl("");
    setNewDoc({ docType: "RC", title: "", fileUrl: "", isVerified: true });
    setError(null);
    setFieldErrors({});
    setDocError(null);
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
      year: String(v.year),
      price: String(v.price),
      mileageKm: String(v.mileageKm),
      fuelType: v.fuelType,
      transmission: v.transmission,
      engineCc: v.engineCc ? String(v.engineCc) : "",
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
    const autoTitle = buildListingTitle(
      v.brand,
      v.model,
      v.variant || "",
      String(v.year)
    );
    setTitleManuallyEdited(Boolean(v.title && v.title.trim() !== autoTitle));
    const initialDocs = v.documents || [];
    setImages(v.images || []);
    setDocuments(initialDocs);
    setNewImageUrl("");
    setNewDoc({
      docType: getNextAvailableDocType(initialDocs),
      title: "",
      fileUrl: "",
      isVerified: true,
    });
    setError(null);
    setFieldErrors({});
    setDocError(null);
    setModalOpen(true);
  };

  const updateIdentityField = (
    field: "brand" | "model" | "variant" | "year",
    value: string
  ) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (!titleManuallyEdited) {
        next.title = buildListingTitle(
          next.brand,
          next.model,
          next.variant,
          next.year
        );
      }
      return next;
    });
    setFieldErrors((prev) => ({
      ...prev,
      [field]: undefined,
      ...(!titleManuallyEdited ? { title: undefined } : {}),
    }));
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

  const validateVehicleForm = (): FieldErrors<VehicleField> => ({
    type: !form.type ? "Please select a vehicle type" : undefined,
    title: validateRequiredText(form.title, "Listing title", 3, 150),
    brand: validateRequiredText(form.brand, "Brand", 1, 60),
    model: validateRequiredText(form.model, "Model", 1, 80),
    variant:
      form.variant.trim().length > 80
        ? "Variant must be at most 80 characters"
        : undefined,
    year: validatePositiveNumber(form.year, "Year", { min: 1980, max: 2030 }),
    price: validatePositiveNumber(form.price, "Asking price"),
    mileageKm: validatePositiveNumber(form.mileageKm, "Mileage", { allowZero: true }),
    fuelType: !form.fuelType ? "Please select a fuel type" : undefined,
    transmission: !form.transmission ? "Please select a transmission" : undefined,
    engineCc: form.engineCc.trim()
      ? validatePositiveNumber(form.engineCc, "Engine CC")
      : undefined,
    color: validateRequiredText(form.color, "Color", 2, 40),
    registrationNumber: validateRequiredText(
      form.registrationNumber,
      "Registration number",
      3,
      30
    ),
    registrationCity: validateRequiredText(
      form.registrationCity,
      "Registration city",
      2,
      60
    ),
    description: validateRequiredText(form.description, "Description", 5, 4000),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErrors = validateVehicleForm();
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setError("Please fix the highlighted validation errors before saving.");
      return;
    }

    setSaving(true);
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
        type: form.type as "CAR" | "BIKE",
        title: form.title.trim(),
        brand: form.brand.trim(),
        model: form.model.trim(),
        variant: form.variant.trim() || undefined,
        year: Number(form.year),
        price: Number(form.price),
        mileageKm: Number(form.mileageKm),
        fuelType: form.fuelType as Vehicle["fuelType"],
        transmission: form.transmission as Vehicle["transmission"],
        engineCc: form.engineCc.trim() ? Number(form.engineCc) : null,
        color: form.color.trim(),
        ownersCount: Number(form.ownersCount),
        registrationNumber: form.registrationNumber.trim(),
        registrationCity: form.registrationCity.trim(),
        description: form.description.trim(),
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

  const handleDuplicate = async (v: Vehicle) => {
    setTableError(null);
    setDuplicatingId(v.id);
    try {
      const suffix = " (Copy)";
      const maxBaseLen = 150 - suffix.length;
      const baseTitle = v.title.trim();
      const duplicateTitle =
        baseTitle.length > maxBaseLen
          ? `${baseTitle.slice(0, maxBaseLen).trimEnd()}${suffix}`
          : `${baseTitle}${suffix}`;

      await adminFetch("/admin/vehicles", {
        method: "POST",
        body: JSON.stringify({
          type: v.type,
          title: duplicateTitle,
          brand: v.brand,
          model: v.model,
          variant: v.variant || undefined,
          year: v.year,
          price: v.price,
          mileageKm: v.mileageKm,
          fuelType: v.fuelType,
          transmission: v.transmission,
          engineCc: v.engineCc ?? null,
          color: v.color,
          ownersCount: v.ownersCount ?? 1,
          registrationNumber: v.registrationNumber,
          registrationCity: v.registrationCity,
          description: v.description,
          highlights: v.highlights || [],
          specifications: v.specifications || {},
          isPublished: false,
          isFeatured: false,
          images: (v.images || []).map((img, i) => ({
            url: img.url,
            isPrimary: img.isPrimary,
            sortOrder: i,
          })),
          documents: (v.documents || []).map((d) => ({
            docType: d.docType,
            title: d.title,
            fileUrl: d.fileUrl,
            isVerified: d.isVerified,
          })),
        }),
      });
      await loadVehicles();
    } catch (err) {
      setTableError(err instanceof Error ? err.message : "Failed to duplicate vehicle");
    } finally {
      setDuplicatingId(null);
    }
  };

  const openDeleteModal = (vehicle: Vehicle) => {
    setDeleteTarget(vehicle);
    setDeleteError(null);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    setTableError(null);
    try {
      await adminFetch(`/admin/vehicles/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadVehicles();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Cannot delete vehicle");
    } finally {
      setDeleting(false);
    }
  };

  const usedDocTypes = new Set(documents.map((d) => d.docType));
  const availableDocTypeOptions = docTypeOptions.map((opt) => ({
    ...opt,
    disabled: usedDocTypes.has(opt.value as VehicleDocument["docType"]),
  }));

  const carVehicles = vehicles.filter((v) => v.type === "CAR");
  const bikeVehicles = vehicles.filter((v) => v.type === "BIKE");
  const tabVehicles = activeTab === "CAR" ? carVehicles : bikeVehicles;
  const visibleVehicles = statusFilter
    ? tabVehicles.filter((v) => v.status === statusFilter)
    : tabVehicles;
  const vehiclePagination = usePagination(
    visibleVehicles,
    10,
    `${activeTab}|${search}|${statusFilter}`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cars &amp; Bikes Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage vehicles, images, specifications, documents, prices, and publish status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("CAR")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "CAR"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Car className="h-4 w-4" />
              Cars ({carVehicles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("BIKE")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "BIKE"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Bike className="h-4 w-4" />
              Bikes ({bikeVehicles.length})
            </button>
          </div>

          <RefreshButton onClick={loadVehicles} loading={loading} />

          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Car / Bike
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <Input
          aria-label="Search vehicles"
          leftIcon={<Search className="h-4 w-4" />}
          rightElement={
            search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                title="Clear search"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            ) : undefined
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, brand, registration..."
          containerClassName="flex-1 min-w-[220px]"
        />
        <Select
          aria-label="Filter by vehicle status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: "", label: "All Statuses" },
            ...vehicleStatusOptions,
          ]}
          containerClassName="min-w-[175px]"
        />
      </div>

      {tableError && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {tableError}
        </div>
      )}

      {/* Table */}
      <div className="flex h-[calc(100vh-21rem)] min-h-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[calc(100vh-19.5rem)]">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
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
                <td colSpan={7} className="p-8 text-center text-sm text-slate-400">
                  Loading inventory...
                </td>
              </tr>
            ) : visibleVehicles.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-sm text-slate-500">
                  {activeTab === "CAR" ? "No cars found." : "No bikes found."}
                </td>
              </tr>
            ) : (
              vehiclePagination.paginatedItems.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <MediaImage
                        url={v.images?.[0]?.url}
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
                  <td className="px-4 py-3.5 text-sm font-semibold text-slate-700">{v.type}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    {formatPrice(v.price)}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-600">
                    {v.documents?.length ?? 0} docs
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => togglePublish(v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        v.isPublished
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {v.isPublished ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Draft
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
                        onClick={() => handleDuplicate(v)}
                        disabled={duplicatingId === v.id}
                        className="rounded-lg border border-blue-200 p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                        title="Duplicate"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openDeleteModal(v)}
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
        {!loading && (
          <Pagination
            className="shrink-0"
            page={vehiclePagination.page}
            pageSize={vehiclePagination.pageSize}
            totalItems={vehiclePagination.totalItems}
            totalPages={vehiclePagination.totalPages}
            startItem={vehiclePagination.startItem}
            endItem={vehiclePagination.endItem}
            onPageChange={vehiclePagination.setPage}
            onPageSizeChange={vehiclePagination.setPageSize}
          />
        )}
      </div>

      {/* Add/Edit Vehicle Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vehicle-modal-title"
        >
          <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl lg:overflow-visible">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-3.5">
              <div>
                <h2
                  id="vehicle-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {editingId ? "Edit Vehicle & Assets" : "Add New Car or Bike"}
                </h2>
                <p className="text-xs text-slate-500">
                  Fill in vehicle details, media, and verified documents below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSave} className="px-6 py-4">
              <div className="grid gap-5 lg:grid-cols-12">
                {/* Left Pane: Core Vehicle Fields */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select
                      label="Vehicle Type"
                      selectSize="sm"
                      required
                      placeholder="-- Select Type --"
                      value={form.type}
                      error={fieldErrors.type}
                      onChange={(e) => {
                        setForm({ ...form, type: e.target.value as "" | "CAR" | "BIKE" });
                        setFieldErrors((prev) => ({ ...prev, type: undefined }));
                      }}
                      options={vehicleTypeOptions}
                    />
                    <Input
                      label="Brand"
                      inputSize="sm"
                      required
                      value={form.brand}
                      error={fieldErrors.brand}
                      onChange={(e) => updateIdentityField("brand", e.target.value)}
                      placeholder="e.g., Hyundai"
                    />
                    <Input
                      label="Model"
                      inputSize="sm"
                      required
                      value={form.model}
                      error={fieldErrors.model}
                      onChange={(e) => updateIdentityField("model", e.target.value)}
                      placeholder="e.g., Creta"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <Input
                      label="Variant"
                      inputSize="sm"
                      value={form.variant}
                      error={fieldErrors.variant}
                      onChange={(e) => updateIdentityField("variant", e.target.value)}
                      placeholder="e.g., SX Turbo"
                    />
                    <Input
                      label="Year"
                      inputSize="sm"
                      required
                      type="number"
                      min={1980}
                      max={2030}
                      placeholder="e.g., 2023"
                      value={form.year}
                      error={fieldErrors.year}
                      onChange={(e) => updateIdentityField("year", e.target.value)}
                    />
                    <Input
                      label="Listing Title"
                      inputSize="sm"
                      required
                      containerClassName="sm:col-span-2"
                      value={form.title}
                      error={fieldErrors.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm({ ...form, title: val });
                        setTitleManuallyEdited(val.trim().length > 0);
                        setFieldErrors((prev) => ({ ...prev, title: undefined }));
                      }}
                      placeholder="e.g., 2022 Hyundai Creta SX Turbo"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="Asking Price (INR)"
                      inputSize="sm"
                      required
                      type="number"
                      min={1}
                      step={1}
                      placeholder="e.g., 500000"
                      value={form.price}
                      error={fieldErrors.price}
                      onChange={(e) => {
                        setForm({ ...form, price: e.target.value });
                        setFieldErrors((prev) => ({ ...prev, price: undefined }));
                      }}
                    />
                    <Input
                      label="Mileage (KM)"
                      inputSize="sm"
                      required
                      type="number"
                      min={0}
                      step={1}
                      placeholder="e.g., 10000"
                      value={form.mileageKm}
                      error={fieldErrors.mileageKm}
                      onChange={(e) => {
                        setForm({ ...form, mileageKm: e.target.value });
                        setFieldErrors((prev) => ({ ...prev, mileageKm: undefined }));
                      }}
                    />
                    <Select
                      label="Fuel Type"
                      selectSize="sm"
                      required
                      placeholder="-- Select Fuel Type --"
                      value={form.fuelType}
                      error={fieldErrors.fuelType}
                      onChange={(e) => {
                        setForm({
                          ...form,
                          fuelType: e.target.value as "" | Vehicle["fuelType"],
                        });
                        setFieldErrors((prev) => ({ ...prev, fuelType: undefined }));
                      }}
                      options={fuelTypeOptions}
                    />
                    <Select
                      label="Transmission"
                      selectSize="sm"
                      required
                      placeholder="-- Select Transmission --"
                      value={form.transmission}
                      error={fieldErrors.transmission}
                      onChange={(e) => {
                        setForm({
                          ...form,
                          transmission: e.target.value as "" | Vehicle["transmission"],
                        });
                        setFieldErrors((prev) => ({ ...prev, transmission: undefined }));
                      }}
                      options={transmissionOptions}
                    />
                    <Input
                      label="Engine CC"
                      inputSize="sm"
                      type="number"
                      min={1}
                      step={1}
                      value={form.engineCc}
                      error={fieldErrors.engineCc}
                      onChange={(e) => {
                        setForm({ ...form, engineCc: e.target.value });
                        setFieldErrors((prev) => ({ ...prev, engineCc: undefined }));
                      }}
                      placeholder="Optional for EV"
                    />
                    <Input
                      label="Color"
                      inputSize="sm"
                      required
                      value={form.color}
                      error={fieldErrors.color}
                      onChange={(e) => {
                        setForm({ ...form, color: e.target.value });
                        setFieldErrors((prev) => ({ ...prev, color: undefined }));
                      }}
                      placeholder="e.g., Pearl White"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Registration Number"
                      inputSize="sm"
                      required
                      value={form.registrationNumber}
                      error={fieldErrors.registrationNumber}
                      onChange={(e) => {
                        setForm({ ...form, registrationNumber: e.target.value });
                        setFieldErrors((prev) => ({
                          ...prev,
                          registrationNumber: undefined,
                        }));
                      }}
                      placeholder="e.g., GJ01AB1234"
                    />
                    <Input
                      label="Registration City"
                      inputSize="sm"
                      required
                      value={form.registrationCity}
                      error={fieldErrors.registrationCity}
                      onChange={(e) => {
                        setForm({ ...form, registrationCity: e.target.value });
                        setFieldErrors((prev) => ({
                          ...prev,
                          registrationCity: undefined,
                        }));
                      }}
                      placeholder="e.g., Ahmedabad"
                    />
                  </div>

                  <Input
                    label="Highlights (comma-separated)"
                    inputSize="sm"
                    value={form.highlightsText}
                    onChange={(e) =>
                      setForm({ ...form, highlightsText: e.target.value })
                    }
                    placeholder="Sunroof, ABS, Single Owner, Service History"
                  />

                  <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(e) =>
                          setForm({ ...form, isPublished: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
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
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      Featured on Homepage
                    </label>
                    {editingId && (
                      <Select
                        selectSize="sm"
                        aria-label="Vehicle status"
                        value={form.status}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            status: e.target.value as Vehicle["status"],
                          })
                        }
                        options={vehicleStatusOptions}
                        containerClassName="ml-auto min-w-[140px]"
                      />
                    )}
                  </div>
                </div>

                {/* Right Pane: Description, Specs, Images & Documents */}
                <div className="space-y-3 lg:col-span-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Textarea
                      label="Description"
                      required
                      rows={2}
                      value={form.description}
                      error={fieldErrors.description}
                      onChange={(e) => {
                        setForm({ ...form, description: e.target.value });
                        setFieldErrors((prev) => ({
                          ...prev,
                          description: undefined,
                        }));
                      }}
                      placeholder="Condition, service record..."
                      className="py-2 text-xs"
                    />
                    <Textarea
                      label="Specs (Key: Value)"
                      rows={2}
                      value={form.specsText}
                      onChange={(e) =>
                        setForm({ ...form, specsText: e.target.value })
                      }
                      placeholder="Engine: 1498 cc"
                      className="py-2 text-xs"
                    />
                  </div>

                  {/* Images Manager */}
                  <div className="rounded-2xl border border-slate-200 p-3.5">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700">
                      <ImagePlus className="h-4 w-4 text-blue-600" />
                      Vehicle Images ({images.length})
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Input
                        inputSize="sm"
                        containerClassName="flex-1 min-w-[150px]"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="Image URL or upload..."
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
                        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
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
                      <div className="mt-2.5 flex max-h-20 flex-wrap gap-2 overflow-y-auto">
                        {images.map((img, i) => (
                          <div
                            key={i}
                            onClick={() =>
                              setImages((prev) =>
                                prev.map((item, idx) => ({
                                  ...item,
                                  isPrimary: idx === i,
                                }))
                              )
                            }
                            title={img.isPrimary ? "Primary photo" : "Click to set as primary photo"}
                            className={`relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition ${
                              img.isPrimary
                                ? "border-blue-600"
                                : "border-slate-200 hover:border-slate-400"
                            }`}
                          >
                            <MediaImage
                              url={img.url}
                              className="h-full w-full object-cover"
                            />
                            {img.isPrimary && (
                              <span className="absolute bottom-0.5 left-0.5 rounded bg-blue-600 px-1 py-0.5 text-[9px] font-bold text-white">
                                Primary
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setImages((prev) => {
                                  const next = prev.filter((_, idx) => idx !== i);
                                  if (next.length > 0 && !next.some((x) => x.isPrimary)) {
                                    next[0] = { ...next[0], isPrimary: true };
                                  }
                                  return next;
                                });
                              }}
                              aria-label="Remove image"
                              className="absolute right-0.5 top-0.5 rounded-full bg-rose-600 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Documents Manager */}
                  <div className="rounded-2xl border border-slate-200 p-3.5">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700">
                      <FileText className="h-4 w-4 text-emerald-600" />
                      Vehicle Documents ({documents.length})
                    </h3>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      <Select
                        selectSize="sm"
                        aria-label="Document type"
                        placeholder={
                          availableDocTypeOptions.every((opt) => opt.disabled)
                            ? "All types added"
                            : undefined
                        }
                        value={newDoc.docType}
                        onChange={(e) => {
                          setNewDoc({
                            ...newDoc,
                            docType: e.target.value as VehicleDocument["docType"] | "",
                          });
                          setDocError(null);
                        }}
                        options={availableDocTypeOptions}
                      />
                      <Input
                        inputSize="sm"
                        value={newDoc.title}
                        onChange={(e) => {
                          setNewDoc({ ...newDoc, title: e.target.value });
                          setDocError(null);
                        }}
                        placeholder="Document title"
                      />
                      <Input
                        inputSize="sm"
                        value={newDoc.fileUrl}
                        onChange={(e) => {
                          setNewDoc({ ...newDoc, fileUrl: e.target.value });
                          setDocError(null);
                        }}
                        placeholder="Document URL or upload"
                      />
                      <div className="flex gap-1.5">
                        <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                          File
                          <input
                            type="file"
                            className="hidden"
                            onChange={handleDocUpload}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            if (!newDoc.docType) {
                              setDocError("All document types have already been added.");
                              return;
                            }
                            if (usedDocTypes.has(newDoc.docType)) {
                              setDocError(
                                "This document type is already added. Choose a different type."
                              );
                              return;
                            }
                            if (
                              newDoc.title.trim().length < 2 ||
                              !newDoc.fileUrl.trim()
                            ) {
                              setDocError(
                                "Enter a document title (min 2 chars) and upload or paste a file URL."
                              );
                              return;
                            }
                            const nextDocs: VehicleDocument[] = [
                              ...documents,
                              {
                                docType: newDoc.docType,
                                title: newDoc.title.trim(),
                                fileUrl: newDoc.fileUrl.trim(),
                                isVerified: newDoc.isVerified,
                              },
                            ];
                            setDocuments(nextDocs);
                            setDocError(null);
                            setNewDoc({
                              docType: getNextAvailableDocType(nextDocs),
                              title: "",
                              fileUrl: "",
                              isVerified: true,
                            });
                          }}
                          className="flex-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Add Doc
                        </button>
                      </div>
                    </div>
                    {docError && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        {docError}
                      </p>
                    )}
                    {documents.length > 0 && (
                      <div className="mt-2.5 max-h-24 space-y-1 overflow-y-auto">
                        {documents.map((d, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                          >
                            <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span className="truncate">
                                [{d.docType}] {d.title}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextDocs = documents.filter((_, idx) => idx !== i);
                                setDocuments(nextDocs);
                                if (!newDoc.docType) {
                                  setNewDoc((prev) => ({
                                    ...prev,
                                    docType: getNextAvailableDocType(nextDocs),
                                  }));
                                }
                              }}
                              className="ml-2 shrink-0 font-medium text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={closeDeleteModal}
        onConfirm={handleConfirmDelete}
        title="Delete Vehicle"
        description="Are you sure you want to permanently remove this vehicle from inventory? This action cannot be undone."
        itemTitle={deleteTarget?.title}
        itemSubtitle={
          deleteTarget
            ? `${deleteTarget.code} • ${deleteTarget.registrationNumber} • ${formatPrice(deleteTarget.price)}`
            : undefined
        }
        confirmLabel="Delete Vehicle"
        loadingLabel="Deleting..."
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
}
