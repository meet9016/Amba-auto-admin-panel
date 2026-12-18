"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { FormField } from "./FormField";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  error?: string;
  hint?: string;
  options?: SelectOption[];
  placeholder?: string;
  variant?: "light" | "dark";
  selectSize?: "sm" | "md";
  containerClassName?: string;
}

/** Custom accessible dropdown select with clean menu design, auto-flip, and FormField integration. */
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      label,
      error,
      hint,
      options,
      placeholder,
      variant = "light",
      selectSize = "md",
      containerClassName = "",
      className = "",
      required,
      disabled,
      id,
      name,
      value,
      defaultValue,
      onChange,
      children,
      "aria-label": ariaLabel,
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const wrapperRef = useRef<HTMLDivElement>(null);

    const parsedOptions = useMemo<SelectOption[]>(() => {
      if (options) return options;
      const list: SelectOption[] = [];
      React.Children.forEach(children, (child) => {
        if (React.isValidElement<{ value?: string; disabled?: boolean; children?: React.ReactNode }>(child) && child.type === "option") {
          list.push({
            value: String(child.props.value ?? ""),
            label: String(child.props.children ?? ""),
            disabled: Boolean(child.props.disabled),
          });
        }
      });
      return list;
    }, [options, children]);

    const [internalValue, setInternalValue] = useState<string>(
      defaultValue !== undefined ? String(defaultValue) : ""
    );
    const currentValue = value !== undefined ? String(value) : internalValue;

    const [open, setOpen] = useState(false);
    const [openUpward, setOpenUpward] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const allItems = useMemo<SelectOption[]>(() => {
      if (!placeholder) return parsedOptions;
      return [{ value: "", label: placeholder }, ...parsedOptions];
    }, [parsedOptions, placeholder]);

    const selectedOption = parsedOptions.find((o) => o.value === currentValue);
    const displayLabel = selectedOption?.label ?? placeholder ?? "Select...";
    const isPlaceholderShown = !selectedOption;

    useEffect(() => {
      if (!open) return;
      const handlePointerDown = (event: MouseEvent) => {
        if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      };
      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      };
      document.addEventListener("mousedown", handlePointerDown);
      document.addEventListener("keydown", handleEscape);
      return () => {
        document.removeEventListener("mousedown", handlePointerDown);
        document.removeEventListener("keydown", handleEscape);
      };
    }, [open]);

    const toggleOpen = () => {
      if (disabled) return;
      if (!open && wrapperRef.current) {
        const rect = wrapperRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 240 && spaceAbove > spaceBelow);
        const currentIdx = allItems.findIndex((o) => o.value === currentValue);
        setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
      }
      setOpen((prev) => !prev);
    };

    const selectValue = (nextVal: string) => {
      if (value === undefined) {
        setInternalValue(nextVal);
      }
      onChange?.({
        target: { value: nextVal, name: name ?? "" },
        currentTarget: { value: nextVal, name: name ?? "" },
      } as unknown as React.ChangeEvent<HTMLSelectElement>);
      setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        toggleOpen();
        return;
      }
      if (!open) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1 < allItems.length ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : allItems.length - 1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const item = allItems[activeIndex];
        if (item && !item.disabled) {
          selectValue(item.value);
        }
      }
    };

    const sizeClasses =
      selectSize === "sm" ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-sm";

    const stateClasses =
      variant === "dark"
        ? error
          ? "border-rose-500 bg-slate-800 text-white focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
          : open
          ? "border-blue-500 bg-slate-800 text-white ring-2 ring-blue-500/20"
          : "border-slate-700 bg-slate-800 text-white hover:border-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        : error
        ? "border-rose-400 bg-white text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
        : open
        ? "border-blue-500 bg-white text-slate-900 ring-2 ring-blue-500/15"
        : "border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

    const menuSurface =
      variant === "dark"
        ? "border-slate-700 bg-slate-900 text-slate-100 shadow-xl shadow-black/40"
        : "border-slate-200 bg-white text-slate-900 shadow-xl shadow-slate-900/10";

    return (
      <FormField
        label={label}
        htmlFor={selectId}
        required={required}
        error={error}
        hint={hint}
        variant={variant}
        className={containerClassName}
      >
        <div ref={wrapperRef} className="relative">
          {name && <input type="hidden" name={name} value={currentValue} />}
          <button
            ref={ref}
            id={selectId}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label={ariaLabel || label}
            aria-required={required}
            aria-invalid={Boolean(error)}
            disabled={disabled}
            onClick={toggleOpen}
            onKeyDown={handleKeyDown}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border text-left outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${sizeClasses} ${stateClasses} ${className}`}
          >
            <span
              className={`truncate ${
                isPlaceholderShown
                  ? variant === "dark"
                    ? "text-slate-400"
                    : "text-slate-400"
                  : ""
              }`}
            >
              {displayLabel}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                open ? "rotate-180 text-blue-600" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {open && (
            <ul
              role="listbox"
              aria-labelledby={selectId}
              className={`absolute left-0 z-50 max-h-60 w-full overflow-y-auto rounded-xl border p-1.5 ${menuSurface} ${
                openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
              }`}
            >
              {allItems.length === 0 ? (
                <li className="px-3 py-2 text-xs text-slate-400">
                  No options available
                </li>
              ) : (
                allItems.map((opt, idx) => {
                  const isSelected = opt.value === currentValue;
                  const isFocused = idx === activeIndex;
                  const isEmptyPlaceholder = opt.value === "" && Boolean(placeholder);
                  return (
                    <li
                      key={`${opt.value}-${idx}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled}
                      onMouseEnter={() => {
                        if (!opt.disabled) setActiveIndex(idx);
                      }}
                      onClick={() => {
                        if (!opt.disabled) selectValue(opt.value);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition ${
                        selectSize === "sm" ? "text-xs" : "text-sm"
                      } ${
                        opt.disabled
                          ? "cursor-not-allowed text-slate-400 opacity-50"
                          : isSelected
                          ? variant === "dark"
                            ? "cursor-pointer bg-blue-600/20 font-medium text-blue-400"
                            : "cursor-pointer bg-blue-50 font-medium text-blue-700"
                          : isFocused
                          ? variant === "dark"
                            ? "cursor-pointer bg-slate-800 text-white"
                            : "cursor-pointer bg-slate-100 text-slate-900"
                          : isEmptyPlaceholder
                          ? "cursor-pointer text-slate-400 hover:bg-slate-50"
                          : variant === "dark"
                          ? "cursor-pointer text-slate-200 hover:bg-slate-800"
                          : "cursor-pointer text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && !isEmptyPlaceholder && (
                        <Check className="h-4 w-4 shrink-0 text-blue-600" />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>
      </FormField>
    );
  }
);

Select.displayName = "Select";
