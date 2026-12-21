"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Gavel, Play, Plus, Radio, Search, Trophy, X } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import {
  FieldErrors,
  hasErrors,
  validatePositiveNumber,
} from "@/lib/validation";
import {
  DatePicker,
  Input,
  MediaImage,
  RefreshButton,
  Select,
} from "@/components/ui";
import { Auction, Vehicle } from "@/types";

type AuctionField =
  | "vehicleId"
  | "startsAt"
  | "endsAt"
  | "startingPrice"
  | "bidIncrement";

const auctionFilterOptions = [
  { value: "", label: "All Auctions" },
  { value: "LIVE", label: "Live Now" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "ENDED_PENDING_APPROVAL", label: "Pending Approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function AdminAuctionsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [startingPrice, setStartingPrice] = useState("");
  const [bidIncrement, setBidIncrement] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<AuctionField>>({});
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aucs, vehs] = await Promise.all([
        adminFetch<Auction[]>(
          statusFilter ? `/admin/auctions?status=${statusFilter}` : "/admin/auctions"
        ),
        adminFetch<Vehicle[]>("/admin/vehicles?status=AVAILABLE"),
      ]);
      setAuctions(aucs);
      setAvailableVehicles(vehs);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openScheduleModal = () => {
    setVehicleId("");
    setStartsAt("");
    setEndsAt("");
    setStartingPrice("");
    setBidIncrement("");
    setFieldErrors({});
    setError(null);
    setModalOpen(true);
  };

  const validateAuctionForm = (): FieldErrors<AuctionField> => {
    const next: FieldErrors<AuctionField> = {
      vehicleId: !vehicleId ? "Please select an available vehicle" : undefined,
      startsAt: !startsAt ? "Start date & time is required" : undefined,
      endsAt: !endsAt ? "End date & time is required" : undefined,
      startingPrice: validatePositiveNumber(startingPrice, "Starting price", {
        integer: false,
      }),
      bidIncrement: validatePositiveNumber(bidIncrement, "Bid increment", {
        integer: false,
      }),
    };
    if (startsAt && endsAt) {
      const startMs = new Date(startsAt).getTime();
      const endMs = new Date(endsAt).getTime();
      if (Number.isNaN(startMs)) next.startsAt = "Invalid start date & time";
      if (Number.isNaN(endMs)) next.endsAt = "Invalid end date & time";
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
        next.endsAt = "End date & time must be after start date & time";
      }
    }
    return next;
  };

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErrors = validateAuctionForm();
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      await adminFetch("/admin/auctions", {
        method: "POST",
        body: JSON.stringify({
          vehicleId,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          startingPrice: Number(startingPrice),
          bidIncrement: Number(bidIncrement),
        }),
      });
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule auction");
    } finally {
      setSubmitting(false);
    }
  };

  const displayedAuctions = useMemo(() => {
    let base = auctions;
    if (!statusFilter) {
      const latestByVehicle = new Map<string, Auction>();
      for (const a of auctions) {
        const key = a.vehicleId || a.vehicle?.id || a.id;
        const existing = latestByVehicle.get(key);
        if (!existing || a.roundNumber > existing.roundNumber) {
          latestByVehicle.set(key, a);
        }
      }
      base = Array.from(latestByVehicle.values());
    }
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter((a) =>
      [
        a.auctionCode,
        a.vehicle?.title,
        a.highestBidder?.name,
        a.highestBidder?.dealerProfile?.dealershipName,
      ]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }, [auctions, statusFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Live Dealer Auctions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Schedule auctions, monitor real-time dealer bidding, and approve or reschedule results.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            aria-label="Search auctions"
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
            placeholder="Search code, vehicle, dealer..."
            containerClassName="min-w-[220px]"
          />
          <Select
            aria-label="Filter auctions by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={auctionFilterOptions}
            containerClassName="min-w-[180px]"
          />
          <RefreshButton onClick={loadData} loading={loading} />
          <button
            onClick={openScheduleModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Schedule Auction
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-white" />
      ) : displayedAuctions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No auctions found.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {displayedAuctions.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {a.auctionCode} • Round {a.roundNumber}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      a.status === "LIVE"
                        ? "bg-emerald-50 text-emerald-700"
                        : a.status === "ENDED_PENDING_APPROVAL"
                        ? "bg-amber-50 text-amber-700"
                        : a.status === "APPROVED"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {a.status === "LIVE" && <Radio className="h-3 w-3 animate-pulse" />}
                    {a.status}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <MediaImage
                    url={a.vehicle.images?.[0]?.url}
                    className="h-16 w-24 rounded-xl object-cover"
                  />
                  <div>
                    <h3 className="line-clamp-1 text-base font-bold text-slate-900">
                      {a.vehicle.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Start: {formatPrice(a.startingPrice)} • +{formatPrice(a.bidIncrement)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">
                      {a.status === "APPROVED"
                        ? "Winning Bid"
                        : a.status === "ENDED_PENDING_APPROVAL"
                        ? "Final Highest Bid"
                        : "Current Highest"}
                    </p>
                    <p className="font-bold text-slate-900">
                      {a.currentHighestBid ? formatPrice(a.currentHighestBid) : "No bids"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Total Bids</p>
                    <p className="font-bold text-slate-900">{a._count?.bids ?? 0}</p>
                  </div>
                </div>

                {a.highestBidder && (
                  <div
                    className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                      a.status === "APPROVED"
                        ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
                        : a.status === "ENDED_PENDING_APPROVAL"
                        ? "border-amber-200 bg-amber-50/80 text-amber-800"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Trophy
                      className={`h-4 w-4 shrink-0 ${
                        a.status === "APPROVED"
                          ? "text-emerald-600"
                          : a.status === "ENDED_PENDING_APPROVAL"
                          ? "text-amber-600"
                          : "text-blue-600"
                      }`}
                    />
                    <div className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">
                        {a.status === "APPROVED"
                          ? "Winner: "
                          : a.status === "ENDED_PENDING_APPROVAL"
                          ? "Highest Bidder: "
                          : a.status === "LIVE"
                          ? "Leading: "
                          : "Top Bidder: "}
                      </span>
                      <span className="font-bold">
                        {a.highestBidder.dealerProfile?.dealershipName ||
                          a.highestBidder.name}
                      </span>
                      {a.highestBidder.dealerProfile?.city && (
                        <span className="opacity-80">
                          {" "}
                          ({a.highestBidder.dealerProfile.city})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                <Link
                  href={`/auctions/${a.id}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
                >
                  <Gavel className="h-4 w-4" />
                  Open Live Monitor
                </Link>
                {a.status === "SCHEDULED" && (
                  <button
                    onClick={async () => {
                      await adminFetch(`/admin/auctions/${a.id}/start`, {
                        method: "POST",
                      });
                      loadData();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    title="Start Now"
                  >
                    <Play className="h-4 w-4" />
                    Start
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Auction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Schedule Vehicle Auction</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form noValidate onSubmit={handleCreateAuction} className="mt-4 space-y-4">
              <Select
                label="Select Available Vehicle"
                required
                placeholder="-- Choose Vehicle --"
                value={vehicleId}
                error={fieldErrors.vehicleId}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  const found = availableVehicles.find((v) => v.id === e.target.value);
                  if (found) setStartingPrice(String(Math.round(found.price * 0.8)));
                  setFieldErrors((prev) => ({
                    ...prev,
                    vehicleId: undefined,
                    ...(found ? { startingPrice: undefined } : {}),
                  }));
                }}
                options={availableVehicles.map((v) => ({
                  value: v.id,
                  label: `${v.title} (${formatPrice(v.price)})`,
                }))}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DatePicker
                  label="Start Date & Time"
                  required
                  mode="datetime"
                  value={startsAt}
                  error={fieldErrors.startsAt}
                  onChange={(val) => {
                    setStartsAt(val);
                    setFieldErrors((prev) => ({
                      ...prev,
                      startsAt: undefined,
                      endsAt: undefined,
                    }));
                  }}
                />
                <DatePicker
                  label="End Date & Time"
                  required
                  mode="datetime"
                  value={endsAt}
                  error={fieldErrors.endsAt}
                  onChange={(val) => {
                    setEndsAt(val);
                    setFieldErrors((prev) => ({ ...prev, endsAt: undefined }));
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Starting Price (INR)"
                  required
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g., 400000"
                  value={startingPrice}
                  error={fieldErrors.startingPrice}
                  onChange={(e) => {
                    setStartingPrice(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, startingPrice: undefined }));
                  }}
                />
                <Input
                  label="Bid Increment (INR)"
                  required
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g., 10000"
                  value={bidIncrement}
                  error={fieldErrors.bidIncrement}
                  onChange={(e) => {
                    setBidIncrement(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, bidIncrement: undefined }));
                  }}
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? "Scheduling..." : "Create & Schedule Auction"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
