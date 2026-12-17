"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, PackageCheck, Plus, X } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import {
  FieldErrors,
  hasErrors,
  validatePhone,
  validatePositiveNumber,
  validateRequiredText,
} from "@/lib/validation";
import { Input, MediaImage, Select, Textarea } from "@/components/ui";
import { Handover, Vehicle } from "@/types";

type HandoverField = "vehicleId" | "buyerName" | "buyerPhone" | "finalPrice";

const initialHandoverForm = {
  vehicleId: "",
  buyerName: "",
  buyerPhone: "",
  finalPrice: "",
  deliveryAddress: "",
  documentsVerified: false,
  notes: "",
};

export default function AdminHandoversPage() {
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [eligibleVehicles, setEligibleVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors<HandoverField>>({});

  const [form, setForm] = useState(initialHandoverForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [h, allVeh] = await Promise.all([
        adminFetch<Handover[]>("/admin/handovers"),
        adminFetch<Vehicle[]>("/admin/vehicles"),
      ]);
      setHandovers(h);
      setEligibleVehicles(
        allVeh.filter((v) => v.status === "AVAILABLE" || v.status === "BOOKED")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const markHandedOver = async (id: string) => {
    const deliveryAddress = prompt("Delivery / Showroom handover location:", "Flagship Showroom Hub") || undefined;
    await adminFetch(`/admin/handovers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "HANDED_OVER",
        documentsVerified: true,
        deliveryAddress,
      }),
    });
    loadData();
  };

  const validateHandoverForm = (): FieldErrors<HandoverField> => ({
    vehicleId: !form.vehicleId ? "Please select a vehicle" : undefined,
    buyerName: validateRequiredText(form.buyerName, "Buyer full name", 2, 100),
    buyerPhone: validatePhone(form.buyerPhone, "Buyer phone"),
    finalPrice: validatePositiveNumber(form.finalPrice, "Final price"),
  });

  const handleCreateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors = validateHandoverForm();
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      await adminFetch("/admin/handovers", {
        method: "POST",
        body: JSON.stringify({
          vehicleId: form.vehicleId,
          buyerName: form.buyerName.trim(),
          buyerPhone: form.buyerPhone.trim(),
          finalPrice: Number(form.finalPrice),
          deliveryAddress: form.deliveryAddress.trim() || undefined,
          documentsVerified: form.documentsVerified,
          notes: form.notes.trim() || undefined,
        }),
      });
      setModalOpen(false);
      setForm(initialHandoverForm);
      setErrors({});
      loadData();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create handover record"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Vehicle Sales &amp; Handover
          </h1>
          <p className="text-xs text-slate-500">
            Track direct customer sales and approved dealer auction wins through final vehicle handover.
          </p>
        </div>
        <button
          onClick={() => {
            setForm(initialHandoverForm);
            setErrors({});
            setSubmitError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Record Direct Sale Handover
        </button>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white" />
      ) : handovers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No pending or completed handovers yet. Confirm a booking or approve an auction bid to create one.
        </div>
      ) : (
        <div className="space-y-4">
          {handovers.map((h) => (
            <div
              key={h.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-4">
                <MediaImage
                  url={h?.vehicle?.images?.[0]?.url}
                  className="h-20 w-28 rounded-xl object-cover"
                />
                <div>
                  <span className="text-xs font-semibold text-blue-600">
                    {h.saleType === "AUCTION"
                      ? `Auction Win (${h.auction?.auctionCode || ""})`
                      : `Direct Sale (${h.booking?.bookingCode || "Manual"})`}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {h?.vehicle?.title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Buyer/Dealer: <strong>{h?.buyerName}</strong> • {h?.buyerPhone}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    Final Agreed Value: {formatPrice(h.finalPrice)}
                  </p>
                  {h.deliveryAddress && (
                    <p className="text-xs text-slate-500">
                      Location: {h.deliveryAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${h.status === "HANDED_OVER"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                    }`}
                >
                  {h.status === "HANDED_OVER" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <PackageCheck className="h-3.5 w-3.5" />
                  )}
                  {h.status}
                </span>

                {h.status === "PENDING_HANDOVER" && (
                  <button
                    onClick={() => markHandedOver(h.id)}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Complete Handover
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Create Direct Sale Handover
              </h2>
              <button onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <form noValidate onSubmit={handleCreateHandover} className="mt-4 space-y-3.5">
              <Select
                label="Vehicle"
                required
                placeholder="-- Select Vehicle --"
                value={form.vehicleId}
                error={errors.vehicleId}
                onChange={(e) => {
                  const v = eligibleVehicles.find((x) => x.id === e.target.value);
                  setForm({
                    ...form,
                    vehicleId: e.target.value,
                    finalPrice: v ? String(v.price) : form.finalPrice,
                  });
                  setErrors((prev) => ({
                    ...prev,
                    vehicleId: undefined,
                    ...(v ? { finalPrice: undefined } : {}),
                  }));
                }}
                options={eligibleVehicles.map((v) => ({
                  value: v.id,
                  label: `${v.title} (${v.status})`,
                }))}
              />
              <Input
                label="Buyer Full Name"
                required
                placeholder="Enter buyer or dealer name"
                value={form.buyerName}
                error={errors.buyerName}
                onChange={(e) => {
                  setForm({ ...form, buyerName: e.target.value });
                  setErrors((prev) => ({ ...prev, buyerName: undefined }));
                }}
              />
              <Input
                label="Buyer Phone"
                required
                type="tel"
                placeholder="e.g., 9876543210"
                value={form.buyerPhone}
                error={errors.buyerPhone}
                onChange={(e) => {
                  setForm({ ...form, buyerPhone: e.target.value });
                  setErrors((prev) => ({ ...prev, buyerPhone: undefined }));
                }}
              />
              <Input
                label="Final Price (INR)"
                required
                type="number"
                min={1}
                step={1}
                placeholder="e.g., 450000"
                value={form.finalPrice}
                error={errors.finalPrice}
                onChange={(e) => {
                  setForm({ ...form, finalPrice: e.target.value });
                  setErrors((prev) => ({ ...prev, finalPrice: undefined }));
                }}
              />
              <Input
                label="Handover Address"
                placeholder="Showroom or delivery address (optional)"
                value={form.deliveryAddress}
                onChange={(e) =>
                  setForm({ ...form, deliveryAddress: e.target.value })
                }
              />
              <Textarea
                label="Notes"
                rows={2}
                placeholder="Optional handover notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.documentsVerified}
                  onChange={(e) =>
                    setForm({ ...form, documentsVerified: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Documents verified for handover
              </label>
              {submitError && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {submitError}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Handover Record"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
