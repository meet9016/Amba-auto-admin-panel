"use client";

import React, { useId } from "react";
import { FormField } from "./FormField";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  variant?: "light" | "dark";
  containerClassName?: string;
}

/** Reusable multiline textarea with unified styling, red required mark, and error state. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      hint,
      variant = "light",
      containerClassName = "",
      className = "",
      required,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || generatedId;

    const stateClasses =
      variant === "dark"
        ? error
          ? "border-rose-500 bg-slate-800 text-white placeholder:text-slate-500 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
          : "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        : error
        ? "border-rose-400 bg-white text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
        : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

    return (
      <FormField
        label={label}
        htmlFor={textareaId}
        required={required}
        error={error}
        hint={hint}
        variant={variant}
        className={containerClassName}
      >
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${stateClasses} ${className}`}
          {...props}
        />
      </FormField>
    );
  }
);

Textarea.displayName = "Textarea";
