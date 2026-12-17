"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { MediaImage, Select } from "@/components/ui";
import { Booking } from "@/types";

const bookingFilterOptions = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const url = statusFilter
        ? `/admin/bookings?status=${statusFilter}`
        : "/admin/bookings";
      const data = await adminFetch<Booking[]>(url);
      setBookings(data);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const updateStatus = async (
    id: string,
    status: "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED"
  ) => {
    setActionError(null);
    const adminNotes = prompt(`Optional note for marking booking ${status}:`, "") || undefined;
    try {
      await adminFetch(`/admin/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, adminNotes }),
      });
      loadBookings();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update booking");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Free Vehicle Bookings
          </h1>
          <p className="text-xs text-slate-500">
            Confirming a booking locks the vehicle and automatically rejects competing pending requests.
          </p>
        </div>
        <Select
          aria-label="Filter bookings by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={bookingFilterOptions}
          containerClassName="min-w-[170px]"
        />
      </div>

      {actionError && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No bookings found.
          </div>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-4">
                <MediaImage
                  url={b.vehicle.images?.[0]?.url}
                  className="h-20 w-28 rounded-xl object-cover"
                />
                <div>
                  <span className="text-xs font-semibold text-blue-600">
                    {b.bookingCode} • Vehicle Status: {b.vehicle.status}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {b.vehicle.title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Customer: <strong>{b.customer.name}</strong> ({b.customer.email}) •{" "}
                    {b.phone}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    Price: {formatPrice(b.vehicle.price)}
                  </p>
                  {b.customerNotes && (
                    <p className="mt-1 text-xs text-slate-500">
                      Customer Note: &ldquo;{b.customerNotes}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {b.status}
                </span>

                {b.status === "PENDING" && (
                  <>
                    <button
                      onClick={() => updateStatus(b.id, "CONFIRMED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Booking
                    </button>
                    <button
                      onClick={() => updateStatus(b.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </>
                )}

                {b.status === "CONFIRMED" && (
                  <>
                    <button
                      onClick={() => updateStatus(b.id, "COMPLETED")}
                      className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Mark Sold / Ready for Handover
                    </button>
                    <button
                      onClick={() => updateStatus(b.id, "CANCELLED")}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
