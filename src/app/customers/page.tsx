"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, Plus, ShieldBan, UserCheck, Users, X } from "lucide-react";
import { adminFetch } from "@/lib/api";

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
  _count: { bids: number; highestIn: number };
}

export default function CustomersAndDealersPage() {
  const [tab, setTab] = useState<"customers" | "dealers">("dealers");
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [dealers, setDealers] = useState<DealerRow[]>([]);
  const [dealerModal, setDealerModal] = useState(false);
  const [dealerForm, setDealerForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    password: "",
    dealershipName: "",
    licenseNumber: "",
    address: "",
  });

  const loadAll = useCallback(async () => {
    const [c, d] = await Promise.all([
      adminFetch<CustomerRow[]>("/admin/customers"),
      adminFetch<DealerRow[]>("/admin/dealers"),
    ]);
    setCustomers(c);
    setDealers(d);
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

  const handleAddDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch("/admin/dealers", {
      method: "POST",
      body: JSON.stringify({ ...dealerForm, approvalStatus: "APPROVED" }),
    });
    setDealerModal(false);
    setDealerForm({
      name: "",
      email: "",
      phone: "",
      city: "",
      password: "",
      dealershipName: "",
      licenseNumber: "",
      address: "",
    });
    loadAll();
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

        {tab === "dealers" && (
          <button
            onClick={() => setDealerModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Approved Dealer
          </button>
        )}
      </div>

      {tab === "dealers" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Dealership</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">License &amp; City</th>
                <th className="px-4 py-3">Bids</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dealers.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {d.dealerProfile?.dealershipName}
                    </p>
                    <p className="text-xs text-slate-500">{d.name}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{d.email}</p>
                    <p>{d.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{d.dealerProfile?.licenseNumber}</p>
                    <p>{d.dealerProfile?.city}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{d._count.bids}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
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
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {d.dealerProfile?.approvalStatus !== "APPROVED" && (
                        <button
                          onClick={() => setDealerApproval(d.id, "APPROVED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {d.dealerProfile?.approvalStatus !== "SUSPENDED" && (
                        <button
                          onClick={() => setDealerApproval(d.id, "SUSPENDED")}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600"
                        >
                          <ShieldBan className="h-3.5 w-3.5" /> Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.city || "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{c.email}</p>
                    <p>{c.phone || "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c._count.bookings} bookings • {c._count.wishlists} saved
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        c.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {c.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleUserActive(c.id, !c.isActive)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      {c.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
            <form onSubmit={handleAddDealer} className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Dealership Name *"
                value={dealerForm.dealershipName}
                onChange={(e) =>
                  setDealerForm({ ...dealerForm, dealershipName: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                required
                placeholder="Contact Person Name *"
                value={dealerForm.name}
                onChange={(e) => setDealerForm({ ...dealerForm, name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email *"
                value={dealerForm.email}
                onChange={(e) => setDealerForm({ ...dealerForm, email: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Phone *"
                value={dealerForm.phone}
                onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="City *"
                value={dealerForm.city}
                onChange={(e) => setDealerForm({ ...dealerForm, city: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="License / GST Number *"
                value={dealerForm.licenseNumber}
                onChange={(e) =>
                  setDealerForm({ ...dealerForm, licenseNumber: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="password"
                placeholder="Password *"
                value={dealerForm.password}
                onChange={(e) =>
                  setDealerForm({ ...dealerForm, password: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Address *"
                value={dealerForm.address}
                onChange={(e) =>
                  setDealerForm({ ...dealerForm, address: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white sm:col-span-2"
              >
                Create &amp; Approve Dealer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
