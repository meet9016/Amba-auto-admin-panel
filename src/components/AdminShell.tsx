"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarCheck2,
  Car,
  FileSpreadsheet,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminFetch } from "@/lib/api";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vehicles", label: "Vehicles & Docs", icon: Car },
  { href: "/bookings", label: "Bookings", icon: CalendarCheck2 },
  { href: "/auctions", label: "Live Auctions", icon: Gavel },
  { href: "/customers", label: "Customers & Dealers", icon: Users },
  { href: "/handovers", label: "Sales & Handover", icon: PackageCheck },
  { href: "/content", label: "Banners & Enquiries", icon: FileSpreadsheet },
  { href: "/reports", label: "Reports & Logs", icon: BarChart3 },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, loading, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (pathname === "/login") return;
    if (!loading && !admin) {
      router.push("/login");
    }
  }, [admin, loading, pathname, router]);

  useEffect(() => {
    if (!admin) return;
    adminFetch<{ isRead: boolean }[]>("/admin/notifications")
      .then((list) => setUnreadCount(list.filter((n) => !n.isRead).length))
      .catch(() => {});
  }, [admin, pathname]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (loading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading AutoVault Admin...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 text-slate-300 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-hidden">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-white">AutoVault Admin</p>
            <p className="text-xs font-medium text-slate-400">
              Control Center
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 rounded-xl bg-slate-900 p-3">
            <p className="text-sm font-semibold text-white">{admin.name}</p>
            <p className="truncate text-xs text-slate-400">{admin.email}</p>
          </div>
          <button
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-900 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 bg-slate-950 p-4 text-slate-300">
            <div className="mb-5 flex items-center justify-between">
              <span className="font-bold text-white">AutoVault Admin</span>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium ${
                      pathname === item.href
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-900 hover:text-white"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div
            className="flex-1 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-base font-semibold text-slate-800">
              {navItems.find((n) =>
                n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)
              )?.label || "Admin Workspace"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/reports"
              className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              title="Alerts & Activity"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              href="/auctions"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              <Gavel className="h-4 w-4" />
              Live Auctions
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
