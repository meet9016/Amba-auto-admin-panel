"use client";

import React, { useEffect, useState } from "react";
import { Activity, Download, FileBarChart2 } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { downloadCsv, formatPrice } from "@/lib/format";

interface ReportsResponse {
  inventorySummary: {
    type: string;
    status: string;
    _count: { _all: number };
    _avg: { price: number | null };
  }[];
  auctionSummary: {
    id: string;
    auctionCode: string;
    roundNumber: number;
    status: string;
    startingPrice: number;
    currentHighestBid: number | null;
    vehicle: { title: string; type: string; brand: string };
    highestBidder?: {
      name: string;
      dealerProfile?: { dealershipName: string } | null;
    } | null;
    _count: { bids: number };
  }[];
  bookingSummary: { status: string; _count: { _all: number } }[];
  handoverSummary: {
    id: string;
    saleType: string;
    buyerName: string;
    finalPrice: number;
    status: string;
    vehicle: { title: string; code: string };
  }[];
}

interface ActivityLogRow {
  id: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor?: { name: string; email: string } | null;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);

  useEffect(() => {
    Promise.all([
      adminFetch<ReportsResponse>("/admin/reports"),
      adminFetch<ActivityLogRow[]>("/admin/activity-logs"),
    ]).then(([r, l]) => {
      setReports(r);
      setLogs(l);
    });
  }, []);

  if (!reports) {
    return <div className="p-8 text-sm text-slate-500">Generating reports...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Business Reports &amp; Audit Logs
          </h1>
          <p className="text-xs text-slate-500">
            Export inventory, auction performance, handover records, and inspect activity logs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              downloadCsv(
                "auction-report.csv",
                reports.auctionSummary.map((a) => ({
                  AuctionCode: a.auctionCode,
                  Vehicle: a.vehicle.title,
                  Round: a.roundNumber,
                  Status: a.status,
                  StartingPrice: a.startingPrice,
                  HighestBid: a.currentHighestBid ?? 0,
                  TotalBids: a._count.bids,
                  LeadingDealer:
                    a.highestBidder?.dealerProfile?.dealershipName ||
                    a.highestBidder?.name ||
                    "",
                }))
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export Auctions CSV
          </button>
          <button
            onClick={() =>
              downloadCsv(
                "handovers-report.csv",
                reports.handoverSummary.map((h) => ({
                  VehicleCode: h.vehicle.code,
                  Vehicle: h.vehicle.title,
                  SaleType: h.saleType,
                  Buyer: h.buyerName,
                  FinalPrice: h.finalPrice,
                  Status: h.status,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            <Download className="h-3.5 w-3.5" /> Export Sales/Handovers CSV
          </button>
        </div>
      </div>

      {/* Inventory & Booking Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileBarChart2 className="h-4 w-4 text-blue-600" />
            Inventory Breakdown
          </h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Type</th>
                <th className="py-2">Status</th>
                <th className="py-2">Count</th>
                <th className="py-2">Avg Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.inventorySummary.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2 font-semibold">{row.type}</td>
                  <td className="py-2">{row.status}</td>
                  <td className="py-2 font-bold">{row._count._all}</td>
                  <td className="py-2">{formatPrice(Math.round(row._avg.price || 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Auction Performance</h2>
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            {reports.auctionSummary.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {a.vehicle.title} (R{a.roundNumber})
                  </p>
                  <p className="text-slate-500">
                    {a.auctionCode} • {a._count.bids} bids • {a.status}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">
                    {a.currentHighestBid ? formatPrice(a.currentHighestBid) : "No bids"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Start: {formatPrice(a.startingPrice)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Activity className="h-4 w-4 text-slate-600" />
          System Audit &amp; Activity Logs
        </h2>
        <div className="mt-4 max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="flex flex-wrap justify-between gap-2 py-2.5">
              <div>
                <span className="font-bold text-slate-900">{l.action}</span>
                <span className="ml-2 text-slate-500">
                  {l.entityType} ({l.entityId.slice(0, 8)}…) •{" "}
                  {l.actor?.name || l.actorRole}
                </span>
              </div>
              <span className="text-slate-400">
                {new Date(l.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
