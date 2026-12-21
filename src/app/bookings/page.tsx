"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bike,
  Car,
  CheckCircle2,
  PackageCheck,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import {
  Input,
  MediaImage,
  Pagination,
  RefreshButton,
  Select,
  Textarea,
  usePagination,
} from "@/components/ui";
import { Booking } from "@/types";

type BookingActionStatus = "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED";
type BookingVehicleTab = "CAR" | "BIKE";

const bookingFilterOptions = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_BADGE_MAP: Record<Booking["status"], string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  CONFIRMED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  COMPLETED: "border-blue-200 bg-blue-50 text-blue-700",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-700",
  CANCELLED: "border-slate-200 bg-slate-100 text-slate-600",
};

const ACTION_META: Record<
  BookingActionStatus,
  {
    title: string;
    subtitle: string;
    notice?: string;
    noticeTone?: "amber" | "blue" | "rose";
    confirmLabel: string;
    submittingLabel: string;
    buttonClass: string;
    iconBgClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  CONFIRMED: {
    title: "Confirm Vehicle Booking",
    subtitle: "Approve customer request and reserve this vehicle",
    notice:
      "Confirming this booking locks the vehicle as BOOKED and automatically rejects competing pending requests.",
    noticeTone: "amber",
    confirmLabel: "Confirm Booking",
    submittingLabel: "Confirming...",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700",
    iconBgClass: "bg-emerald-50 text-emerald-600",
    Icon: CheckCircle2,
  },
  REJECTED: {
    title: "Reject Booking Request",
    subtitle: "Decline this pending customer booking",
    confirmLabel: "Reject Booking",
    submittingLabel: "Rejecting...",
    buttonClass: "bg-rose-600 hover:bg-rose-700",
    iconBgClass: "bg-rose-50 text-rose-600",
    Icon: XCircle,
  },
  COMPLETED: {
    title: "Mark Sold & Ready for Handover",
    subtitle: "Complete direct sale from confirmed booking",
    notice:
      "This marks the vehicle as SOLD and creates a pending vehicle handover record.",
    noticeTone: "blue",
    confirmLabel: "Mark Sold / Handover",
    submittingLabel: "Updating...",
    buttonClass: "bg-blue-600 hover:bg-blue-700",
    iconBgClass: "bg-blue-50 text-blue-600",
    Icon: PackageCheck,
  },
  CANCELLED: {
    title: "Cancel Confirmed Booking",
    subtitle: "Release the vehicle reservation",
    notice:
      "Cancelling a confirmed booking releases the vehicle back to AVAILABLE status.",
    noticeTone: "rose",
    confirmLabel: "Cancel Booking",
    submittingLabel: "Cancelling...",
    buttonClass: "bg-slate-900 hover:bg-slate-800",
    iconBgClass: "bg-amber-50 text-amber-600",
    Icon: AlertTriangle,
  },
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeTab, setActiveTab] = useState<BookingVehicleTab>("CAR");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Action confirmation modal state
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    status: BookingActionStatus;
  } | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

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

  const openActionModal = (booking: Booking, status: BookingActionStatus) => {
    setActionError(null);
    setModalError(null);
    setAdminNotes("");
    setPendingAction({ booking, status });
  };

  const closeActionModal = () => {
    if (submittingAction) return;
    setPendingAction(null);
    setAdminNotes("");
    setModalError(null);
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;
    setModalError(null);
    setActionError(null);
    setSubmittingAction(true);
    try {
      await adminFetch(`/admin/bookings/${pendingAction.booking.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: pendingAction.status,
          adminNotes: adminNotes.trim() || undefined,
        }),
      });
      setPendingAction(null);
      setAdminNotes("");
      await loadBookings();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Failed to update booking"
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const carBookings = bookings.filter((b) => b.vehicle?.type === "CAR");
  const bikeBookings = bookings.filter((b) => b.vehicle?.type === "BIKE");
  const tabBookings = activeTab === "CAR" ? carBookings : bikeBookings;
  const searchTerm = search.trim().toLowerCase();
  const visibleBookings = searchTerm
    ? tabBookings.filter((b) =>
        [
          b.bookingCode,
          b.vehicle?.title,
          b.customer?.name,
          b.customer?.email,
          b.phone,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(searchTerm))
      )
    : tabBookings;
  const bookingPagination = usePagination(
    visibleBookings,
    10,
    `${activeTab}|${statusFilter}|${search}`
  );

  const activeMeta = pendingAction ? ACTION_META[pendingAction.status] : null;
  const ActiveIcon = activeMeta?.Icon;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Free Vehicle Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Confirming a booking locks the vehicle and automatically rejects competing pending requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("CAR")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === "CAR"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
            >
              <Car className="h-4 w-4" />
              Cars ({carBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("BIKE")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === "BIKE"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
            >
              <Bike className="h-4 w-4" />
              Bikes ({bikeBookings.length})
            </button>
          </div>

          <Input
            aria-label="Search bookings"
            leftIcon={<Search className="h-4 w-4" />}
            rightElement={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking, customer, vehicle..."
            containerClassName="min-w-[220px]"
          />

          <Select
            aria-label="Filter bookings by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={bookingFilterOptions}
            containerClassName="min-w-[170px]"
          />

          <RefreshButton onClick={loadBookings} loading={loading} />
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      <div className="flex h-[calc(100vh-16rem)] min-h-[320px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[calc(100vh-14rem)]">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Booking &amp; Vehicle</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-slate-400">
                  Loading bookings...
                </td>
              </tr>
            ) : visibleBookings.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-sm text-slate-500">
                  {activeTab === "CAR"
                    ? "No car bookings found."
                    : "No bike bookings found."}
                </td>
              </tr>
            ) : (
              bookingPagination.paginatedItems.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <MediaImage
                        url={b.vehicle.images?.[0]?.url}
                        alt={b.vehicle.title}
                        className="h-12 w-18 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-600">
                          {b.bookingCode} • {b.vehicle.status}
                        </p>
                        <p className="font-semibold text-slate-900">
                          {b.vehicle.title}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {b.customer.name}
                    </p>
                    <p className="text-xs">{b.customer.email}</p>
                    <p className="text-xs text-slate-500">
                      {b.phone && b.phone !== "N/A" ? b.phone : "—"}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap font-semibold text-slate-900">
                    {formatPrice(b.vehicle.price)}
                  </td>

                  <td className="max-w-[240px] px-4 py-3.5 text-sm text-slate-600">
                    {b.customerNotes || b.adminNotes ? (
                      <div className="space-y-1 text-xs">
                        {b.customerNotes && (
                          <p className="line-clamp-2 text-slate-600">
                            <span className="font-semibold text-slate-700">Customer:</span>{" "}
                            &ldquo;{b.customerNotes}&rdquo;
                          </p>
                        )}
                        {b.adminNotes && (
                          <p className="line-clamp-2 text-slate-500">
                            <span className="font-semibold text-slate-700">Admin:</span>{" "}
                            {b.adminNotes}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE_MAP[b.status]
                        }`}
                    >
                      {b.status}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      {b.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => openActionModal(b, "CONFIRMED")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Confirm Booking
                          </button>
                          <button
                            onClick={() => openActionModal(b, "REJECTED")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </button>
                        </>
                      )}

                      {b.status === "CONFIRMED" && (
                        <>
                          <button
                            onClick={() => openActionModal(b, "COMPLETED")}
                            className="rounded-xl bg-blue-600 px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-blue-700"
                          >
                            Mark Sold / Ready for Handover
                          </button>
                          <button
                            onClick={() => openActionModal(b, "CANCELLED")}
                            className="rounded-xl border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {b.status !== "PENDING" && b.status !== "CONFIRMED" && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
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
            page={bookingPagination.page}
            pageSize={bookingPagination.pageSize}
            totalItems={bookingPagination.totalItems}
            totalPages={bookingPagination.totalPages}
            startItem={bookingPagination.startItem}
            endItem={bookingPagination.endItem}
            onPageChange={bookingPagination.setPage}
            onPageSizeChange={bookingPagination.setPageSize}
          />
        )}
      </div>

      {/* Professional Booking Status Confirmation Modal */}
      {pendingAction && activeMeta && ActiveIcon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-action-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${activeMeta.iconBgClass}`}
                >
                  <ActiveIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="booking-action-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    {activeMeta.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeMeta.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeActionModal}
                disabled={submittingAction}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {pendingAction.booking.bookingCode}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatPrice(pendingAction.booking.vehicle.price)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {pendingAction.booking.vehicle.title}
                </p>
                <p className="mt-1 text-slate-600">
                  Customer: <strong className="text-slate-800">{pendingAction.booking.customer.name}</strong>{" "}
                  ({pendingAction.booking.customer.email})
                  {pendingAction.booking.phone && pendingAction.booking.phone !== "N/A"
                    ? ` • ${pendingAction.booking.phone}`
                    : ""}
                </p>
                {pendingAction.booking.customerNotes && (
                  <p className="mt-1.5 border-t border-slate-200/80 pt-1.5 text-slate-500">
                    Customer Note: &ldquo;{pendingAction.booking.customerNotes}&rdquo;
                  </p>
                )}
              </div>

              {activeMeta.notice && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${activeMeta.noticeTone === "amber"
                    ? "border-amber-200 bg-amber-50/80 text-amber-800"
                    : activeMeta.noticeTone === "blue"
                      ? "border-blue-200 bg-blue-50/80 text-blue-800"
                      : "border-rose-200 bg-rose-50/80 text-rose-800"
                    }`}
                >
                  {activeMeta.notice}
                </div>
              )}

              <Textarea
                label="Admin Note (Optional)"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add showroom instructions, inspection time, or internal note..."
              />

              {modalError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
                >
                  {modalError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeActionModal}
                  disabled={submittingAction}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${activeMeta.buttonClass}`}
                >
                  {submittingAction
                    ? activeMeta.submittingLabel
                    : activeMeta.confirmLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
