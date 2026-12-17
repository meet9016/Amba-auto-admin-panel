"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Gavel, Play, Plus, Radio, X } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice, resolveMediaUrl } from "@/lib/format";
import { Auction, Vehicle } from "@/types";

export default function AdminAuctionsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [startingPrice, setStartingPrice] = useState(200000);
  const [bidIncrement, setBidIncrement] = useState(10000);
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
    const now = new Date();
    const start = new Date(now.getTime() + 5 * 60000);
    const end = new Date(now.getTime() + 65 * 60000);
    setStartsAt(start.toISOString().slice(0, 16));
    setEndsAt(end.toISOString().slice(0, 16));
    if (availableVehicles[0]) {
      setVehicleId(availableVehicles[0].id);
      setStartingPrice(Math.round(availableVehicles[0].price * 0.8));
    }
    setError(null);
    setModalOpen(true);
  };

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Live Dealer Auctions
          </h1>
          <p className="text-xs text-slate-500">
            Schedule auctions, monitor real-time dealer bidding, and approve or reschedule results.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Auctions</option>
            <option value="LIVE">Live Now</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ENDED_PENDING_APPROVAL">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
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
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {auctions.map((a) => (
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
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
                  <img
                    src={resolveMediaUrl(a.vehicle.images?.[0]?.url)}
                    alt=""
                    className="h-16 w-24 rounded-xl object-cover"
                  />
                  <div>
                    <h3 className="line-clamp-1 text-sm font-bold text-slate-900">
                      {a.vehicle.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Start: {formatPrice(a.startingPrice)} • +{formatPrice(a.bidIncrement)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Current Highest</p>
                    <p className="font-bold text-slate-900">
                      {a.currentHighestBid ? formatPrice(a.currentHighestBid) : "No bids"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Total Bids</p>
                    <p className="font-bold text-slate-900">{a._count?.bids ?? 0}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                <Link
                  href={`/auctions/${a.id}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-blue-600"
                >
                  <Gavel className="h-3.5 w-3.5" />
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
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    title="Start Now"
                  >
                    <Play className="h-3.5 w-3.5" />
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
            <form onSubmit={handleCreateAuction} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Select Available Vehicle *
                </label>
                <select
                  required
                  value={vehicleId}
                  onChange={(e) => {
                    setVehicleId(e.target.value);
                    const found = availableVehicles.find((v) => v.id === e.target.value);
                    if (found) setStartingPrice(Math.round(found.price * 0.8));
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <option value="">-- Choose Vehicle --</option>
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} ({formatPrice(v.price)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Start Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    End Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Starting Price (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Bid Increment (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    value={bidIncrement}
                    onChange={(e) => setBidIncrement(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!vehicleId}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
              >
                Create &amp; Schedule Auction
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
