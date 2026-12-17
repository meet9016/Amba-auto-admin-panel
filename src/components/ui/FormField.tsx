"use client";

import React from "react";

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  variant?: "light" | "dark";
  className?: string;
  children: React.ReactNode;
}

/** Shared field wrapper with label, red required indicator, hint, and inline error. */
export function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  variant = "light",
  className = "",
  children,
}: FormFieldProps) {
  const labelColor = variant === "dark" ? "text-slate-200" : "text-slate-700";
  const hintColor = variant === "dark" ? "text-slate-400" : "text-slate-500";
  const errorColor = variant === "dark" ? "text-rose-400" : "text-rose-600";

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className={`mb-1.5 block text-sm font-medium ${labelColor}`}
        >
          {label}
          {required && (
            <span className="ml-1 font-semibold text-rose-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className={`mt-1 text-xs font-medium ${errorColor}`}>
          {error}
        </p>
      ) : hint ? (
        <p className={`mt-1 text-xs ${hintColor}`}>{hint}</p>
      ) : null}
    </div>
  );
}
