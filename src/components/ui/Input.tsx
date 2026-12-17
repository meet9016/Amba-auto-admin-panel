"use client";

import React, { useId } from "react";
import { FormField } from "./FormField";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  variant?: "light" | "dark";
  inputSize?: "sm" | "md";
  containerClassName?: string;
}

/** Reusable text/number/date input with unified styling, red required mark, and error state. */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightElement,
      variant = "light",
      inputSize = "md",
      containerClassName = "",
      className = "",
      required,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    const sizeClasses =
      inputSize === "sm" ? "py-2 text-xs" : "py-2.5 text-sm";

    const paddingClasses = `${leftIcon ? "pl-9" : "px-3"} ${
      rightElement ? "pr-9" : leftIcon ? "pr-3" : ""
    }`;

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
        htmlFor={inputId}
        required={required}
        error={error}
        hint={hint}
        variant={variant}
        className={containerClassName}
      >
        <div className="relative">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={Boolean(error)}
            className={`w-full rounded-xl border outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${sizeClasses} ${paddingClasses} ${stateClasses} ${className}`}
            {...props}
          />
          {rightElement && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              {rightElement}
            </span>
          )}
        </div>
      </FormField>
    );
  }
);

Input.displayName = "Input";
