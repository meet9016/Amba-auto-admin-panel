"use client";

import React from "react";
import { RefreshCw } from "lucide-react";

export interface RefreshButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
  className?: string;
}

/** Shared icon-only toolbar button for refreshing module data on demand. */
export function RefreshButton({
  onClick,
  loading = false,
  label = "Refresh",
  className = "",
}: RefreshButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      title={loading ? "Refreshing..." : label}
      aria-label={loading ? "Refreshing" : label}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <RefreshCw
        className={`h-4 w-4 ${loading ? "animate-spin text-blue-600" : ""}`}
      />
    </button>
  );
}
