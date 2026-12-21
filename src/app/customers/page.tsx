"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Plus,
  Search,
  ShieldBan,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { adminFetch } from "@/lib/api";
import {
  FieldErrors,
  hasErrors,
  validateEmail,
  validatePhone,
  validateRequiredText,
} from "@/lib/validation";
import { Input, Pagination, RefreshButton, Select, usePagination } from "@/components/ui";
import { Auction } from "@/types";

type DealerField =
  | "dealershipName"
  | "name"
  | "email"
  | "phone"
  | "city"
  | "licenseNumber"
  | "password"
  | "address";

const emptyDealerForm = {
  name: "",
  email: "",
  phone: "",
  city: "",
  password: "",
  dealershipName: "",
  licenseNumber: "",
  address: "",
};

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { bookings: number; wishlists: number; enquiries: number };
}

interface DealerRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  isActive: boolean;
  dealerProfile: {
    dealershipName: string;
    licenseNumber: string;
    address: string;
    city: string;
    approvalStatus: "PENDING" | "APPROVED" | "SUSPENDED";
  } | null;
  _count: {
    bids: number;
    auctionsBid?: number;
    won?: number;
    highestIn: number;
  };
}

export default function CustomersAndDealersPage() {
  const [tab, setTab] = useState<"customers" | "dealers">("dealers");
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [dealers, setDealers] = useState<DealerRow[]>([]);
  const [wonFromAuctions, setWonFromAuctions] = useState<Record<string, number>>({});
  const [dealerModal, setDealerModal] = useState(false);
  const [dealerForm, setDealerForm] = useState(emptyDealerForm);
  const [dealerErrors, setDealerErrors] = useState<FieldErrors<DealerField>>({});
  const [dealerSubmitError, setDealerSubmitError] = useState<string | null>(null);
  const [dealerSubmitting, setDealerSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [dealerApprovalFilter, setDealerApprovalFilter] = useState("");

  const searchLower = search.trim().toLowerCase();
  const filteredDealers = dealers.filter((d) => {
    if (
      dealerApprovalFilter &&
      d.dealerProfile?.approvalStatus !== dealerApprovalFilter
    ) {
      return false;
    }
    if (!searchLower) return true;
    return [
      d.name,
      d.email,
      d.phone,
      d.city,
      d.dealerProfile?.dealershipName,
      d.dealerProfile?.licenseNumber,
      d.dealerProfile?.city,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(searchLower));
  });

  const filteredCustomers = searchLower
    ? customers.filter((c) =>
        [c.name, c.email, c.phone, c.city]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(searchLower))
      )
    : customers;

  const pendingDealersCount = dealers.filter(
    (d) => d.dealerProfile?.approvalStatus === "PENDING"
  ).length;

  const dealerPagination = usePagination(
    filteredDealers,
    10,
    `${tab}|${search}|${dealerApprovalFilter}`
  );
  const customerPagination = usePagination(
    filteredCustomers,
    10,
    `${tab}|${search}`
  );

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [c, d, auctions] = await Promise.all([
        adminFetch<CustomerRow[]>("/admin/customers"),
        adminFetch<DealerRow[]>("/admin/dealers"),
        adminFetch<Auction[]>("/admin/auctions").catch(() => [] as Auction[]),
      ]);
      const wonMap: Record<string, number> = {};
      for (const a of auctions) {
        if (a.status === "APPROVED" && a.highestBidderId) {
          wonMap[a.highestBidderId] = (wonMap[a.highestBidderId] ?? 0) + 1;
        }
      }
      setWonFromAuctions(wonMap);
      setCustomers(c);
      setDealers(d);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleUserActive = async (id: string, isActive: boolean) => {
    await adminFetch(`/admin/users/${id}/toggle-active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
    loadAll();
  };

  const setDealerApproval = async (
    id: string,
    approvalStatus: "APPROVED" | "SUSPENDED" | "PENDING"
  ) => {
    await adminFetch(`/admin/dealers/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ approvalStatus }),
    });
    loadAll();
  };

  const validateDealerForm = (): FieldErrors<DealerField> => ({
    dealershipName: validateRequiredText(
      dealerForm.dealershipName,
      "Dealership name",
      2,
      120
    ),
    name: validateRequiredText(dealerForm.name, "Contact person name", 2, 100),
    email: validateEmail(dealerForm.email, "Email"),
    phone: validatePhone(dealerForm.phone, "Phone"),
    city: validateRequiredText(dealerForm.city, "City", 2, 60),
    licenseNumber: validateRequiredText(
      dealerForm.licenseNumber,
      "License / GST number",
      3,
      60
    ),
    password: validateRequiredText(dealerForm.password, "Password", 6, 100),
    address: validateRequiredText(dealerForm.address, "Address", 5, 300),
  });

  const handleAddDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setDealerSubmitError(null);
    const nextErrors = validateDealerForm();
    setDealerErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setDealerSubmitting(true);
    try {
      await adminFetch("/admin/dealers", {
        method: "POST",
        body: JSON.stringify({
          name: dealerForm.name.trim(),
          email: dealerForm.email.trim(),
          phone: dealerForm.phone.trim(),
          city: dealerForm.city.trim(),
          password: dealerForm.password,
          dealershipName: dealerForm.dealershipName.trim(),
          licenseNumber: dealerForm.licenseNumber.trim(),
          address: dealerForm.address.trim(),
          approvalStatus: "APPROVED",
        }),
      });
      setDealerModal(false);
      setDealerForm(emptyDealerForm);
      setDealerErrors({});
      loadAll();
    } catch (err) {
      setDealerSubmitError(
        err instanceof Error ? err.message : "Failed to create dealer"
      );
    } finally {
      setDealerSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("dealers")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "dealers"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Dealers ({dealers.length})
          </button>
          <button
            onClick={() => setTab("customers")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "customers"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200"
            }`}
          >
            <Users className="h-4 w-4" />
            Customers ({customers.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tab === "dealers" && pendingDealersCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setDealerApprovalFilter((prev) =>
                  prev === "PENDING" ? "" : "PENDING"
                )
              }
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                dealerApprovalFilter === "PENDING"
                  ? "border-amber-400 bg-amber-100 text-amber-800"
                  : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
              }`}
            >
              Pending Approvals ({pendingDealersCount})
            </button>
          )}

          <Input
            aria-label="Search users"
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
            placeholder={
              tab === "dealers"
                ? "Search dealership, name, license, city..."
                : "Search customer, email, phone, city..."
            }
            containerClassName="min-w-[230px]"
          />

          {tab === "dealers" && (
            <Select
              aria-label="Filter dealers by approval status"
              value={dealerApprovalFilter}
              onChange={(e) => setDealerApprovalFilter(e.target.value)}
              options={[
                { value: "", label: "All Approvals" },
                { value: "PENDING", label: "Pending" },
                { value: "APPROVED", label: "Approved" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
              containerClassName="min-w-[155px]"
            />
          )}

          <RefreshButton onClick={loadAll} loading={refreshing} />

          {tab === "dealers" && (
            <button
              onClick={() => {
                setDealerForm(emptyDealerForm);
                setDealerErrors({});
                setDealerSubmitError(null);
                setDealerModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Approved Dealer
            </button>
          )}
        </div>
      </div>

      {tab === "dealers" ? (
        <div className="flex h-[calc(100vh-16rem)] min-h-[320px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[calc(100vh-14rem)]">
          <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Dealership</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">License &amp; City</th>
                <th className="px-4 py-3">Bids</th>
                <th className="px-4 py-3">Bids Won</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dealerPagination.paginatedItems.map((d) => {
                const wonCount = d._count.won ?? wonFromAuctions[d.id] ?? 0;
                return (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">
                      {d.dealerProfile?.dealershipName}
                    </p>
                    <p className="text-xs text-slate-500">{d.name}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">
                    <p>{d.email}</p>
                    <p className="text-xs text-slate-500">{d.phone}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">
                    <p>{d.dealerProfile?.licenseNumber}</p>
                    <p className="text-xs text-slate-500">{d.dealerProfile?.city}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {d._count.bids} {d._count.bids === 1 ? "bid" : "bids"}
                    </p>
                    {d._count.auctionsBid !== undefined && (
                      <p className="text-xs text-slate-500">
                        {d._count.auctionsBid}{" "}
                        {d._count.auctionsBid === 1 ? "auction" : "auctions"}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        wonCount > 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {wonCount > 0 && (
                        <Trophy className="h-3.5 w-3.5 text-emerald-600" />
                      )}
                      {wonCount} won
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        d.dealerProfile?.approvalStatus === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700"
                          : d.dealerProfile?.approvalStatus === "PENDING"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {d.dealerProfile?.approvalStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-2">
                      {d.dealerProfile?.approvalStatus !== "APPROVED" && (
                        <button
                          onClick={() => setDealerApproval(d.id, "APPROVED")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve
                        </button>
                      )}
                      {d.dealerProfile?.approvalStatus !== "SUSPENDED" && (
                        <button
                          onClick={() => setDealerApproval(d.id, "SUSPENDED")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 py-1.5 text-[13px] font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <ShieldBan className="h-4 w-4" /> Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <Pagination
            className="shrink-0"
            page={dealerPagination.page}
            pageSize={dealerPagination.pageSize}
            totalItems={dealerPagination.totalItems}
            totalPages={dealerPagination.totalPages}
            startItem={dealerPagination.startItem}
            endItem={dealerPagination.endItem}
            onPageChange={dealerPagination.setPage}
            onPageSizeChange={dealerPagination.setPageSize}
          />
        </div>
      ) : (
        <div className="flex h-[calc(100vh-16rem)] min-h-[320px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[calc(100vh-14rem)]">
          <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customerPagination.paginatedItems.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.city || "—"}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">
                    <p>{c.email}</p>
                    <p className="text-xs text-slate-500">{c.phone || "—"}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-600">
                    {c._count.bookings} bookings • {c._count.wishlists} saved
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        c.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {c.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => toggleUserActive(c.id, !c.isActive)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <UserCheck className="h-4 w-4" />
                      {c.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <Pagination
            className="shrink-0"
            page={customerPagination.page}
            pageSize={customerPagination.pageSize}
            totalItems={customerPagination.totalItems}
            totalPages={customerPagination.totalPages}
            startItem={customerPagination.startItem}
            endItem={customerPagination.endItem}
            onPageChange={customerPagination.setPage}
            onPageSizeChange={customerPagination.setPageSize}
          />
        </div>
      )}

      {/* Add Dealer Modal */}
      {dealerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Onboard Approved Dealer</h2>
              <button onClick={() => setDealerModal(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <form noValidate onSubmit={handleAddDealer} className="mt-4 grid gap-3 sm:grid-cols-2">
              <Input
                label="Dealership Name"
                required
                containerClassName="sm:col-span-2"
                placeholder="e.g., Amba Motors Hub"
                value={dealerForm.dealershipName}
                error={dealerErrors.dealershipName}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, dealershipName: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, dealershipName: undefined }));
                }}
              />
              <Input
                label="Contact Person Name"
                required
                placeholder="Full name"
                value={dealerForm.name}
                error={dealerErrors.name}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, name: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
              <Input
                label="Email"
                required
                type="email"
                placeholder="dealer@example.com"
                value={dealerForm.email}
                error={dealerErrors.email}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, email: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
              <Input
                label="Phone"
                required
                type="tel"
                placeholder="e.g., 9876543210"
                value={dealerForm.phone}
                error={dealerErrors.phone}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, phone: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, phone: undefined }));
                }}
              />
              <Input
                label="City"
                required
                placeholder="e.g., Ahmedabad"
                value={dealerForm.city}
                error={dealerErrors.city}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, city: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, city: undefined }));
                }}
              />
              <Input
                label="License / GST Number"
                required
                placeholder="e.g., 24ABCDE1234F1Z5"
                value={dealerForm.licenseNumber}
                error={dealerErrors.licenseNumber}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, licenseNumber: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, licenseNumber: undefined }));
                }}
              />
              <Input
                label="Password"
                required
                type="password"
                placeholder="Min 6 characters"
                value={dealerForm.password}
                error={dealerErrors.password}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, password: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, password: undefined }));
                }}
              />
              <Input
                label="Address"
                required
                containerClassName="sm:col-span-2"
                placeholder="Full dealership street address"
                value={dealerForm.address}
                error={dealerErrors.address}
                onChange={(e) => {
                  setDealerForm({ ...dealerForm, address: e.target.value });
                  setDealerErrors((prev) => ({ ...prev, address: undefined }));
                }}
              />
              {dealerSubmitError && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:col-span-2">
                  {dealerSubmitError}
                </p>
              )}
              <button
                type="submit"
                disabled={dealerSubmitting}
                className="rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:col-span-2"
              >
                {dealerSubmitting ? "Creating..." : "Create & Approve Dealer"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
