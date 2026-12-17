"use client";

import React, { useEffect, useState } from "react";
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
  Users,
} from "lucide-react";
import { adminFetch } from "@/lib/api";
import { formatPrice, resolveMediaUrl } from "@/lib/format";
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
  recentBookings: Booking[];
  liveAuctions: Auction[];
  recentActivity: {
    id: string;
    action: string;
    entityType: string;
    actorRole: string;
    createdAt: string;
    actor?: { name: string } | null;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch<DashboardData>("/admin/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    );
  }

  const totalVehicles = Math.max(1, data.summary.totalVehicles);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Vehicles</span>
            <Car className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.summary.totalVehicles}
          </p>
          <p className="mt-1 flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Car className="h-3.5 w-3.5" /> {data.summary.carsCount} Cars
            </span>
            <span className="inline-flex items-center gap-1">
              <Bike className="h-3.5 w-3.5" /> {data.summary.bikesCount} Bikes
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Registered Customers</span>
            <Users className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.summary.totalCustomers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Approved Dealers:{" "}
            {data.dealersByStatus.find((d) => d.approvalStatus === "APPROVED")?._count
              ._all ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Handovers</span>
            <PackageCheck className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.summary.pendingHandovers}
          </p>
          <Link
            href="/handovers"
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            Manage Handovers <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Open Enquiries</span>
            <MessageSquare className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.summary.openEnquiries}
          </p>
          <Link
            href="/content"
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            Reply to Customers <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Inventory by Status</h3>
          <div className="mt-4 space-y-3">
            {data.vehiclesByStatus.map((item) => {
              const pct = Math.round((item._count._all / totalVehicles) * 100);
              return (
                <div key={item.status}>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-600">{item.status}</span>
                    <span className="text-slate-900">{item._count._all}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Bookings Overview</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {data.bookingsByStatus.map((b) => (
              <div key={b.status} className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">{b.status}</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {b._count._all}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Auctions Overview</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {data.auctionsByStatus.map((a) => (
              <div key={a.status} className="rounded-xl bg-slate-50 p-3">
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {a.status}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {a._count._all}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Auctions & Recent Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Gavel className="h-4 w-4 text-blue-600" />
              Active &amp; Pending-Approval Auctions
            </h3>
            <Link href="/auctions" className="text-xs font-semibold text-blue-600">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {data.liveAuctions.length === 0 ? (
              <p className="text-xs text-slate-500">No active auctions right now.</p>
            ) : (
              data.liveAuctions.map((a) => (
                <Link
                  key={a.id}
                  href={`/auctions/${a.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(a.vehicle.images?.[0]?.url)}
                      alt=""
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {a.vehicle.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {a.auctionCode} • {a._count?.bids ?? 0} bids
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700">
                      {a.status}
                    </span>
                    <p className="mt-1 text-xs font-bold text-slate-900">
                      {formatPrice(a.currentHighestBid ?? a.startingPrice)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
              Recent Free Booking Requests
            </h3>
            <Link href="/bookings" className="text-xs font-semibold text-blue-600">
              Manage
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentBookings.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{b.vehicle.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {b.customer.name} • {b.bookingCode}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Activity className="h-4 w-4 text-slate-600" />
          Recent System Activity Logs
        </h3>
        <div className="divide-y divide-slate-100">
          {data.recentActivity.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-slate-900">{log.action}</span>
                <span className="ml-2 text-slate-500">
                  ({log.entityType}) by {log.actor?.name || log.actorRole}
                </span>
              </div>
              <span className="text-slate-400">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
