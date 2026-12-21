"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, Download, FileBarChart2, Search, X } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { downloadCsv, formatPrice } from "@/lib/format";
import { Input, Pagination, RefreshButton, usePagination } from "@/components/ui";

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
  const [refreshing, setRefreshing] = useState(false);
  const [logSearch, setLogSearch] = useState("");

  const filteredLogs = logSearch.trim()
    ? logs.filter((l) => {
        const q = logSearch.trim().toLowerCase();
        return [l.action, l.entityType, l.actor?.name, l.actorRole]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q));
      })
    : logs;

  const inventoryPagination = usePagination(reports?.inventorySummary ?? [], 5);
  const logsPagination = usePagination(filteredLogs, 10, logSearch);

  const loadReports = useCallback(async () => {
    setRefreshing(true);
    try {
      const [r, l] = await Promise.all([
        adminFetch<ReportsResponse>("/admin/reports"),
        adminFetch<ActivityLogRow[]>("/admin/activity-logs"),
      ]);
      setReports(r);
      setLogs(l);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!reports) {
    return <div className="p-8 text-sm text-slate-500">Generating reports...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Business Reports &amp; Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Export inventory, auction performance, handover records, and inspect activity logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton onClick={loadReports} loading={refreshing} />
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" /> Export Auctions CSV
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Export Sales/Handovers CSV
          </button>
        </div>
      </div>

      {/* Inventory & Booking Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="p-5 pb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FileBarChart2 className="h-4 w-4 text-blue-600" />
              Inventory Breakdown
            </h2>
          </div>
          <div className="max-h-64 flex-1 overflow-auto px-5">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-white text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2">Type</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Count</th>
                  <th className="py-2">Avg Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventoryPagination.paginatedItems.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 font-semibold">{row.type}</td>
                    <td className="py-2.5">{row.status}</td>
                    <td className="py-2.5 font-bold">{row._count._all}</td>
                    <td className="py-2.5">{formatPrice(Math.round(row._avg.price || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            compact
            className="shrink-0"
            pageSizeOptions={[5, 10, 20]}
            page={inventoryPagination.page}
            pageSize={inventoryPagination.pageSize}
            totalItems={inventoryPagination.totalItems}
            totalPages={inventoryPagination.totalPages}
            startItem={inventoryPagination.startItem}
            endItem={inventoryPagination.endItem}
            onPageChange={inventoryPagination.setPage}
            onPageSizeChange={inventoryPagination.setPageSize}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">Auction Performance</h2>
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            {reports.auctionSummary.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {a.vehicle.title} (R{a.roundNumber})
                  </p>
                  <p className="text-xs text-slate-500">
                    {a.auctionCode} • {a._count.bids} bids • {a.status}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">
                    {a.currentHighestBid ? formatPrice(a.currentHighestBid) : "No bids"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Start: {formatPrice(a.startingPrice)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Activity className="h-4 w-4 text-slate-600" />
            System Audit &amp; Activity Logs ({filteredLogs.length})
          </h2>
          <Input
            aria-label="Search activity logs"
            leftIcon={<Search className="h-4 w-4" />}
            rightElement={
              logSearch ? (
                <button
                  type="button"
                  onClick={() => setLogSearch("")}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Filter by action, entity, user..."
            containerClassName="min-w-[230px]"
          />
        </div>
        <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto px-5 text-sm">
          {logsPagination.paginatedItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No matching activity logs found.
            </p>
          ) : (
            logsPagination.paginatedItems.map((l) => (
              <div key={l.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <div>
                  <span className="font-bold text-slate-900">{l.action}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {l.entityType} ({l.entityId.slice(0, 8)}…) •{" "}
                    {l.actor?.name || l.actorRole}
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(l.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
        <Pagination
          compact
          page={logsPagination.page}
          pageSize={logsPagination.pageSize}
          totalItems={logsPagination.totalItems}
          totalPages={logsPagination.totalPages}
          startItem={logsPagination.startItem}
          endItem={logsPagination.endItem}
          onPageChange={logsPagination.setPage}
          onPageSizeChange={logsPagination.setPageSize}
        />
      </div>
    </div>
  );
}
