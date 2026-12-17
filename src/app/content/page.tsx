"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Image as ImageIcon, MessageSquare, Plus, Trash2, Upload } from "lucide-react";
import { adminFetch, uploadAdminFile } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/format";
import { Banner, Enquiry } from "@/types";

interface SiteContentRow {
  id: string;
  key: string;
  title: string;
  content: string;
  isActive: boolean;
}

export default function ContentBannersEnquiriesPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [contents, setContents] = useState<SiteContentRow[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  const [newBanner, setNewBanner] = useState({
    title: "",
    subtitle: "",
    badgeText: "Featured Offer",
    imageUrl: "",
    ctaLabel: "Explore Now",
    ctaLink: "/cars",
  });

  const [contentForm, setContentForm] = useState({
    key: "hero_trust_strip",
    title: "Why Buy With AutoVault",
    content: "",
    isActive: true,
  });

  const loadAll = useCallback(async () => {
    const [b, c, e] = await Promise.all([
      adminFetch<Banner[]>("/admin/banners"),
      adminFetch<SiteContentRow[]>("/admin/content"),
      adminFetch<Enquiry[]>("/admin/enquiries"),
    ]);
    setBanners(b);
    setContents(c);
    setEnquiries(e);
    if (c[0]) {
      setContentForm({
        key: c[0].key,
        title: c[0].title,
        content: c[0].content,
        isActive: c[0].isActive,
      });
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const up = await uploadAdminFile(file, "banners");
    setNewBanner((prev) => ({ ...prev, imageUrl: up.fileUrl }));
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch("/admin/banners", {
      method: "POST",
      body: JSON.stringify({ ...newBanner, sortOrder: banners.length, isActive: true }),
    });
    setNewBanner({
      title: "",
      subtitle: "",
      badgeText: "Featured Offer",
      imageUrl: "",
      ctaLabel: "Explore Now",
      ctaLink: "/cars",
    });
    loadAll();
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch("/admin/content", {
      method: "PUT",
      body: JSON.stringify(contentForm),
    });
    loadAll();
    alert("Website content updated!");
  };

  const handleReplyEnquiry = async (enq: Enquiry) => {
    const reply = prompt(`Reply to ${enq.name} (${enq.subject}):`, enq.adminReply || "");
    if (!reply) return;
    await adminFetch(`/admin/enquiries/${enq.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "RESOLVED", adminReply: reply }),
    });
    loadAll();
  };

  return (
    <div className="space-y-8">
      {/* Banners Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ImageIcon className="h-5 w-5 text-blue-600" />
          Homepage Banners
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={resolveMediaUrl(b.imageUrl)}
                  alt=""
                  className="h-16 w-24 rounded-xl object-cover"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">{b.title}</p>
                  <p className="line-clamp-1 text-xs text-slate-500">{b.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    await adminFetch(`/admin/banners/${b.id}`, {
                      method: "PUT",
                      body: JSON.stringify({ isActive: !b.isActive }),
                    });
                    loadAll();
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    b.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {b.isActive ? "Active" : "Hidden"}
                </button>
                <button
                  onClick={async () => {
                    await adminFetch(`/admin/banners/${b.id}`, { method: "DELETE" });
                    loadAll();
                  }}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddBanner} className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <input
            required
            placeholder="Banner Title *"
            value={newBanner.title}
            onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Subtitle *"
            value={newBanner.subtitle}
            onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            required
            placeholder="Image URL or upload *"
            value={newBanner.imageUrl}
            onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <Upload className="h-4 w-4" /> Upload Banner Image
            <input type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add Banner
          </button>
        </form>
      </section>

      {/* Website Content Blocks */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Managed Website Content</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {contents.map((c) => (
            <button
              key={c.key}
              onClick={() =>
                setContentForm({
                  key: c.key,
                  title: c.title,
                  content: c.content,
                  isActive: c.isActive,
                })
              }
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                contentForm.key === c.key
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {c.key}
            </button>
          ))}
        </div>
        <form onSubmit={handleSaveContent} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={contentForm.key}
              onChange={(e) => setContentForm({ ...contentForm, key: e.target.value })}
              placeholder="Content Key"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              value={contentForm.title}
              onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })}
              placeholder="Section Title"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            required
            rows={3}
            value={contentForm.content}
            onChange={(e) => setContentForm({ ...contentForm, content: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Save Content Block
          </button>
        </form>
      </section>

      {/* Customer Enquiries Inbox */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <MessageSquare className="h-5 w-5 text-violet-600" />
          Customer Enquiries ({enquiries.length})
        </h2>
        <div className="mt-4 space-y-3">
          {enquiries.map((enq) => (
            <div
              key={enq.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{enq.subject}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold">
                    {enq.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {enq.name} ({enq.email} • {enq.phone})
                </p>
                <p className="mt-1 text-xs text-slate-700">{enq.message}</p>
                {enq.adminReply && (
                  <p className="mt-1 text-xs font-medium text-blue-700">
                    Reply: {enq.adminReply}
                  </p>
                )}
              </div>
              <button
                onClick={() => handleReplyEnquiry(enq)}
                className="shrink-0 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {enq.adminReply ? "Update Reply" : "Reply & Resolve"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
