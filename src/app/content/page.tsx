"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Image as ImageIcon, MessageSquare, Plus, Trash2, Upload, X } from "lucide-react";
import { adminFetch, uploadAdminFile } from "@/lib/api";
import { FieldErrors, hasErrors, validateRequiredText } from "@/lib/validation";
import {
  ConfirmDeleteModal,
  Input,
  MediaImage,
  RefreshButton,
  Select,
  Textarea,
} from "@/components/ui";
import { Banner, Enquiry } from "@/types";

type BannerField = "title" | "subtitle" | "imageUrl";
type ContentField = "key" | "title" | "content";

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
  const [refreshing, setRefreshing] = useState(false);

  // Banner delete modal state
  const [deleteBannerTarget, setDeleteBannerTarget] = useState<Banner | null>(null);
  const [deletingBanner, setDeletingBanner] = useState(false);
  const [deleteBannerError, setDeleteBannerError] = useState<string | null>(null);

  // Enquiry reply modal state
  const [replyTarget, setReplyTarget] = useState<Enquiry | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState<"IN_PROGRESS" | "RESOLVED">("RESOLVED");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replySubmitting, setReplySubmitting] = useState(false);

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

  const [bannerErrors, setBannerErrors] = useState<FieldErrors<BannerField>>({});
  const [bannerSubmitError, setBannerSubmitError] = useState<string | null>(null);
  const [bannerSubmitting, setBannerSubmitting] = useState(false);

  const [contentErrors, setContentErrors] = useState<FieldErrors<ContentField>>({});
  const [contentStatus, setContentStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [contentSubmitting, setContentSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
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
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerSubmitError(null);
    try {
      const up = await uploadAdminFile(file, "banners");
      setNewBanner((prev) => ({ ...prev, imageUrl: up.fileUrl }));
      setBannerErrors((prev) => ({ ...prev, imageUrl: undefined }));
    } catch (err) {
      setBannerSubmitError(
        err instanceof Error ? err.message : "Failed to upload banner image"
      );
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerSubmitError(null);
    const nextErrors: FieldErrors<BannerField> = {
      title: validateRequiredText(newBanner.title, "Banner title", 2, 140),
      subtitle: validateRequiredText(newBanner.subtitle, "Subtitle", 2, 300),
      imageUrl: validateRequiredText(newBanner.imageUrl, "Banner image URL", 1),
    };
    setBannerErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setBannerSubmitting(true);
    try {
      await adminFetch("/admin/banners", {
        method: "POST",
        body: JSON.stringify({
          ...newBanner,
          title: newBanner.title.trim(),
          subtitle: newBanner.subtitle.trim(),
          imageUrl: newBanner.imageUrl.trim(),
          sortOrder: banners.length,
          isActive: true,
        }),
      });
      setNewBanner({
        title: "",
        subtitle: "",
        badgeText: "Featured Offer",
        imageUrl: "",
        ctaLabel: "Explore Now",
        ctaLink: "/cars",
      });
      setBannerErrors({});
      loadAll();
    } catch (err) {
      setBannerSubmitError(
        err instanceof Error ? err.message : "Failed to add banner"
      );
    } finally {
      setBannerSubmitting(false);
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentStatus(null);
    const nextErrors: FieldErrors<ContentField> = {
      key: validateRequiredText(contentForm.key, "Content key", 2, 80),
      title: validateRequiredText(contentForm.title, "Section title", 2, 150),
      content: validateRequiredText(contentForm.content, "Content", 1),
    };
    setContentErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setContentSubmitting(true);
    try {
      await adminFetch("/admin/content", {
        method: "PUT",
        body: JSON.stringify({
          ...contentForm,
          key: contentForm.key.trim(),
          title: contentForm.title.trim(),
          content: contentForm.content.trim(),
        }),
      });
      await loadAll();
      setContentStatus({ type: "success", text: "Website content updated!" });
    } catch (err) {
      setContentStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save content block",
      });
    } finally {
      setContentSubmitting(false);
    }
  };

  const openReplyModal = (enq: Enquiry) => {
    setReplyTarget(enq);
    setReplyText(enq.adminReply || "");
    setReplyStatus(enq.status === "IN_PROGRESS" ? "IN_PROGRESS" : "RESOLVED");
    setReplyError(null);
  };

  const handleConfirmReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    if (!replyText.trim()) {
      setReplyError("Please enter a reply message.");
      return;
    }
    setReplySubmitting(true);
    setReplyError(null);
    try {
      await adminFetch(`/admin/enquiries/${replyTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: replyStatus,
          adminReply: replyText.trim(),
        }),
      });
      setReplyTarget(null);
      await loadAll();
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Failed to save reply");
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleConfirmDeleteBanner = async () => {
    if (!deleteBannerTarget) return;
    setDeletingBanner(true);
    setDeleteBannerError(null);
    try {
      await adminFetch(`/admin/banners/${deleteBannerTarget.id}`, { method: "DELETE" });
      setDeleteBannerTarget(null);
      await loadAll();
    } catch (err) {
      setDeleteBannerError(
        err instanceof Error ? err.message : "Failed to delete banner"
      );
    } finally {
      setDeletingBanner(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Banners, Content &amp; Enquiries
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage homepage banners, editable website sections, and reply to customer enquiries.
          </p>
        </div>
        <RefreshButton onClick={loadAll} loading={refreshing} />
      </div>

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
                <MediaImage
                  url={b.imageUrl}
                  className="h-16 w-24 rounded-xl object-cover"
                />
                <div>
                  <p className="text-base font-bold text-slate-900">{b.title}</p>
                  <p className="line-clamp-1 text-sm text-slate-500">{b.subtitle}</p>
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
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    b.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {b.isActive ? "Active" : "Hidden"}
                </button>
                <button
                  onClick={() => {
                    setDeleteBannerError(null);
                    setDeleteBannerTarget(b);
                  }}
                  aria-label="Delete banner"
                  title="Delete banner"
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          noValidate
          onSubmit={handleAddBanner}
          className="mt-6 grid items-start gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3"
        >
          <Input
            label="Banner Title"
            required
            placeholder="e.g., Monsoon Car Fest"
            value={newBanner.title}
            error={bannerErrors.title}
            onChange={(e) => {
              setNewBanner({ ...newBanner, title: e.target.value });
              setBannerErrors((prev) => ({ ...prev, title: undefined }));
            }}
          />
          <Input
            label="Subtitle"
            required
            containerClassName="sm:col-span-2"
            placeholder="Short promotional subtitle"
            value={newBanner.subtitle}
            error={bannerErrors.subtitle}
            onChange={(e) => {
              setNewBanner({ ...newBanner, subtitle: e.target.value });
              setBannerErrors((prev) => ({ ...prev, subtitle: undefined }));
            }}
          />
          <Input
            label="Banner Image URL"
            required
            placeholder="Image URL or upload file"
            value={newBanner.imageUrl}
            error={bannerErrors.imageUrl}
            onChange={(e) => {
              setNewBanner({ ...newBanner, imageUrl: e.target.value });
              setBannerErrors((prev) => ({ ...prev, imageUrl: undefined }));
            }}
          />
          <div className="sm:pt-5">
            <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-4 w-4" /> Upload Banner Image
              <input type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
            </label>
          </div>
          <div className="sm:pt-5">
            <button
              type="submit"
              disabled={bannerSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> {bannerSubmitting ? "Adding..." : "Add Banner"}
            </button>
          </div>
          {bannerSubmitError && (
            <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:col-span-3">
              {bannerSubmitError}
            </p>
          )}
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
        <form noValidate onSubmit={handleSaveContent} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Content Key"
              required
              value={contentForm.key}
              error={contentErrors.key}
              onChange={(e) => {
                setContentForm({ ...contentForm, key: e.target.value });
                setContentErrors((prev) => ({ ...prev, key: undefined }));
              }}
              placeholder="e.g., hero_trust_strip"
            />
            <Input
              label="Section Title"
              required
              value={contentForm.title}
              error={contentErrors.title}
              onChange={(e) => {
                setContentForm({ ...contentForm, title: e.target.value });
                setContentErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="Section heading"
            />
          </div>
          <Textarea
            label="Content"
            required
            rows={3}
            value={contentForm.content}
            error={contentErrors.content}
            onChange={(e) => {
              setContentForm({ ...contentForm, content: e.target.value });
              setContentErrors((prev) => ({ ...prev, content: undefined }));
            }}
            placeholder="Enter website section content..."
          />
          {contentStatus && (
            <p
              className={`rounded-xl p-3 text-xs font-medium ${
                contentStatus.type === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {contentStatus.text}
            </p>
          )}
          <button
            type="submit"
            disabled={contentSubmitting}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {contentSubmitting ? "Saving..." : "Save Content Block"}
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
                  <span className="text-base font-bold text-slate-900">{enq.subject}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {enq.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {enq.name} ({enq.email} • {enq.phone})
                </p>
                <p className="mt-1 text-sm text-slate-700">{enq.message}</p>
                {enq.adminReply && (
                  <p className="mt-1 text-sm font-medium text-blue-700">
                    Reply: {enq.adminReply}
                  </p>
                )}
              </div>
              <button
                onClick={() => openReplyModal(enq)}
                className="shrink-0 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {enq.adminReply ? "Update Reply" : "Reply & Resolve"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Enquiry Reply Modal */}
      {replyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!replySubmitting) setReplyTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Reply to Enquiry</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {replyTarget.name} • {replyTarget.email} • {replyTarget.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                disabled={replySubmitting}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <p className="font-semibold text-slate-900">{replyTarget.subject}</p>
              <p className="mt-1 text-slate-600">{replyTarget.message}</p>
            </div>

            <form onSubmit={handleConfirmReply} className="mt-4 space-y-4">
              <Select
                label="Status"
                value={replyStatus}
                onChange={(e) =>
                  setReplyStatus(e.target.value as "IN_PROGRESS" | "RESOLVED")
                }
                options={[
                  { value: "IN_PROGRESS", label: "In Progress" },
                  { value: "RESOLVED", label: "Resolved" },
                ]}
              />

              <Textarea
                label="Admin Reply"
                required
                rows={4}
                value={replyText}
                onChange={(e) => {
                  setReplyText(e.target.value);
                  setReplyError(null);
                }}
                placeholder="Write a clear response for the customer..."
                error={replyError || undefined}
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  disabled={replySubmitting}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replySubmitting}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {replySubmitting ? "Saving..." : "Send Reply"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteBannerTarget)}
        onClose={() => {
          if (!deletingBanner) {
            setDeleteBannerTarget(null);
            setDeleteBannerError(null);
          }
        }}
        onConfirm={handleConfirmDeleteBanner}
        title="Delete Banner"
        description="Are you sure you want to remove this homepage banner? It will no longer appear on the customer website."
        itemTitle={deleteBannerTarget?.title}
        itemSubtitle={deleteBannerTarget?.subtitle}
        confirmLabel="Delete Banner"
        loading={deletingBanner}
        error={deleteBannerError}
      />
    </div>
  );
}
