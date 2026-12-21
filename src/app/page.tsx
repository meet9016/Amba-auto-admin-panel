"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bike,
  CalendarCheck2,
  Car,
  Gavel,
  MessageSquare,
  PackageCheck,
  Plus,
  Radio,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { MediaImage } from "@/components/ui";
import { Auction, Booking } from "@/types";

interface DashboardData {
  summary: {
    totalVehicles: number;
    carsCount: number;
    bikesCount: number;
    totalCustomers: number;
    openEnquiries: number;
    pendingHandovers: number;
  };
  vehiclesByStatus: { status: string; _count: { _all: number } }[];
  bookingsByStatus: { status: string; _count: { _all: number } }[];
  auctionsByStatus: { status: string; _count: { _all: number } }[];
  dealersByStatus: { approvalStatus: string; _count: { _all: number } }[];
  recentBookings: Array<
    Omit<Booking, "vehicle" | "customer"> & {
      vehicle?: Booking["vehicle"] | null;
      customer?: Booking["customer"] | null;
    }
  >;
  liveAuctions: Array<
    Omit<Auction, "vehicle"> & {
      vehicle?: Auction["vehicle"] | null;
    }
  >;
  recentActivity: {
    id: string;
    action: string;
    entityType: string;
    actorRole: string;
    createdAt: string;
    actor?: { name: string; role?: string } | null;
  }[];
}

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Available",
  BOOKED: "Booked",
  IN_AUCTION: "In Auction",
  SOLD: "Sold",
  HANDED_OVER: "Handed Over",
  ARCHIVED: "Archived",
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  LIVE: "Live Now",
  SCHEDULED: "Scheduled",
  ENDED_PENDING_APPROVAL: "Pending Approval",
  ENDED_NO_BIDS: "Ended (No Bids)",
  APPROVED: "Approved",
};

const VEHICLE_BAR_COLORS: Record<string, string> = {
  AVAILABLE: "bg-emerald-500",
  BOOKED: "bg-amber-500",
  IN_AUCTION: "bg-blue-600",
  SOLD: "bg-violet-600",
  HANDED_OVER: "bg-teal-600",
  ARCHIVED: "bg-slate-400",
};

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "LIVE":
    case "AVAILABLE":
    case "APPROVED":
    case "COMPLETED":
    case "HANDED_OVER":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15";
    case "SCHEDULED":
    case "CONFIRMED":
    case "IN_AUCTION":
      return "bg-blue-50 text-blue-700 ring-1 ring-blue-600/15";
    case "PENDING":
    case "BOOKED":
    case "ENDED_PENDING_APPROVAL":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-600/15";
    case "REJECTED":
    case "CANCELLED":
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15";
    default:
      return "bg-slate-100 text-slate-700 ring-1 ring-slate-500/15";
  }
}

function getTileTone(status: string): string {
  switch (status) {
    case "LIVE":
    case "APPROVED":
    case "COMPLETED":
      return "border-emerald-100 bg-emerald-50/50";
    case "SCHEDULED":
    case "CONFIRMED":
      return "border-blue-100 bg-blue-50/50";
    case "PENDING":
    case "ENDED_PENDING_APPROVAL":
      return "border-amber-100 bg-amber-50/50";
    case "REJECTED":
    case "CANCELLED":
      return "border-rose-100 bg-rose-50/50";
    default:
      return "border-slate-100 bg-slate-50/80";
  }
}

function formatStatusLabel(status: string): string {
  return STATUS_LABELS[status] || status.replace(/_/g, " ");
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await adminFetch<DashboardData>("/admin/dashboard");
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard statistics"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-rose-600">
          {error || "Unable to load dashboard data."}
        </p>
        <button
          onClick={() => loadDashboard()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const totalVehicles = Math.max(1, data.summary.totalVehicles);
  const approvedDealers =
    data.dealersByStatus.find((d) => d.approvalStatus === "APPROVED")?._count._all ?? 0;
  const pendingDealers =
    data.dealersByStatus.find((d) => d.approvalStatus === "PENDING")?._count._all ?? 0;
  const liveAuctionsCount =
    data.auctionsByStatus.find((a) => a.status === "LIVE")?._count._all ?? 0;
  const totalBookings = data.bookingsByStatus.reduce(
    (sum, item) => sum + item._count._all,
    0
  );
  const totalAuctions = data.auctionsByStatus.reduce(
    (sum, item) => sum + item._count._all,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Operations Control Center
            </h1>
            {liveAuctionsCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                {liveAuctionsCount} Live Auction{liveAuctionsCount > 1 ? "s" : ""}
              </span>
            )}
            {pendingDealers > 0 && (
              <Link
                href="/customers"
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20 hover:bg-amber-100"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {pendingDealers} Dealer{pendingDealers > 1 ? "s" : ""} Pending Approval
              </Link>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Real-time snapshot of inventory, dealer auctions, customer bookings, and handovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Manage Vehicles
          </Link>
          <Link
            href="/auctions"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Gavel className="h-4 w-4" />
            Auctions
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-sm font-medium text-slate-500">Total Inventory</span>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {data.summary.totalVehicles}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Car className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                <Car className="h-3.5 w-3.5 text-blue-600" /> {data.summary.carsCount} Cars
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                <Bike className="h-3.5 w-3.5 text-indigo-600" /> {data.summary.bikesCount} Bikes
              </span>
            </div>
            <Link
              href="/vehicles"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              View <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-sm font-medium text-slate-500">
                Customers &amp; Dealers
              </span>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {data.summary.totalCustomers}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm text-slate-600">
            <span>
              Approved Dealers: <strong className="text-slate-900">{approvedDealers}</strong>
            </span>
            <Link
              href="/customers"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              View <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-sm font-medium text-slate-500">Pending Handovers</span>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {data.summary.pendingHandovers}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <PackageCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="text-slate-500">Awaiting delivery</span>
            <Link
              href="/handovers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              Manage Handovers <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-sm font-medium text-slate-500">Open Enquiries</span>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {data.summary.openEnquiries}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <MessageSquare className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="text-slate-500">Customer messages</span>
            <Link
              href="/content"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              Reply Now <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Breakdown Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Inventory by Status</h3>
            <Link
              href="/vehicles"
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              Inventory
            </Link>
          </div>
          {data.vehiclesByStatus.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-400">
              No vehicles in inventory yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {data.vehiclesByStatus.map((item) => {
                const count = item._count._all;
                const pct = Math.round((count / totalVehicles) * 100);
                const barColor = VEHICLE_BAR_COLORS[item.status] || "bg-blue-600";
                return (
                  <div key={item.status}>
                    <div className="flex items-center justify-between text-sm font-medium">
                      <span className="text-slate-700">
                        {formatStatusLabel(item.status)}
                      </span>
                      <span className="text-slate-900">
                        <strong>{count}</strong>{" "}
                        <span className="text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Bookings Overview</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {totalBookings} total
            </span>
          </div>
          {data.bookingsByStatus.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-400">
              No booking records yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {data.bookingsByStatus.map((b) => (
                <div
                  key={b.status}
                  className={`rounded-xl border p-3.5 ${getTileTone(b.status)}`}
                >
                  <p className="truncate text-xs font-semibold text-slate-600">
                    {formatStatusLabel(b.status)}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {b._count._all}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Auctions Overview</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {totalAuctions} total
            </span>
          </div>
          {data.auctionsByStatus.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-400">
              No auctions created yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {data.auctionsByStatus.map((a) => (
                <div
                  key={a.status}
                  className={`rounded-xl border p-3.5 ${getTileTone(a.status)}`}
                >
                  <p className="truncate text-xs font-semibold text-slate-600">
                    {formatStatusLabel(a.status)}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {a._count._all}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Auctions & Recent Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Gavel className="h-4 w-4 text-blue-600" />
              Active &amp; Pending-Approval Auctions
            </h3>
            <Link
              href="/auctions"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
            >
              View All <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {data.liveAuctions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No active or scheduled auctions right now.
              </div>
            ) : (
              data.liveAuctions.map((a) => (
                <Link
                  key={a.id}
                  href={`/auctions/${a.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-slate-200 hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MediaImage
                      url={a.vehicle?.images?.[0]?.url}
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {a.vehicle?.title || "Vehicle Unavailable"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {a.auctionCode} • {a._count?.bids ?? 0} bids
                        {a.highestBidder
                          ? ` • ${
                              a.highestBidder.dealerProfile?.dealershipName ||
                              a.highestBidder.name
                            }`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        a.status
                      )}`}
                    >
                      {a.status === "LIVE" && <Radio className="h-2.5 w-2.5 animate-pulse" />}
                      {formatStatusLabel(a.status)}
                    </span>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {formatPrice(a.currentHighestBid ?? a.startingPrice)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
              Recent Free Booking Requests
            </h3>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
            >
              Manage <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No recent booking requests yet.
              </div>
            ) : (
              data.recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {b.vehicle?.title || "Vehicle Unavailable"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {b.customer?.name || "Customer"} • {b.bookingCode}
                      {b.vehicle?.price ? ` • ${formatPrice(b.vehicle.price)}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                      b.status
                    )}`}
                  >
                    {formatStatusLabel(b.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Activity className="h-4 w-4 text-slate-600" />
            Recent System Activity Logs
          </h3>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
          >
            Full Logs <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        {data.recentActivity.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No recent system activity recorded.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentActivity.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                    {log.action}
                  </span>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                    {log.entityType}
                  </span>
                  <span className="text-slate-500">
                    by <strong className="font-medium text-slate-700">{log.actor?.name || log.actorRole}</strong>
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
