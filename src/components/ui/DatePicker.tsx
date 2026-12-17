"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from "lucide-react";
import { FormField } from "./FormField";

export interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  mode?: "date" | "datetime";
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  hint?: string;
  variant?: "light" | "dark";
  min?: string;
  max?: string;
  containerClassName?: string;
  id?: string;
}

interface ParsedDateTime {
  year: number;
  month: number; // 0-11
  day: number;
  hour24: number;
  minute: number;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const pad2 = (n: number) => String(n).padStart(2, "0");

function parseDateValue(value: string): ParsedDateTime | null {
  if (!value) return null;
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/
  );
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour24 = match[4] !== undefined ? Number(match[4]) : 10;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const d = new Date(year, month, day, hour24, minute);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day, hour24, minute };
}

function serializeDateValue(
  parts: ParsedDateTime,
  mode: "date" | "datetime"
): string {
  const datePart = `${parts.year}-${pad2(parts.month + 1)}-${pad2(parts.day)}`;
  if (mode === "date") return datePart;
  return `${datePart}T${pad2(parts.hour24)}:${pad2(parts.minute)}`;
}

function formatReadableDateTime(
  parts: ParsedDateTime,
  mode: "date" | "datetime"
): string {
  const dateStr = `${pad2(parts.day)} ${MONTHS_SHORT[parts.month]} ${parts.year}`;
  if (mode === "date") return dateStr;
  const period = parts.hour24 >= 12 ? "PM" : "AM";
  const hour12 = parts.hour24 % 12 || 12;
  return `${dateStr} • ${pad2(hour12)}:${pad2(parts.minute)} ${period}`;
}

function toDayKey(year: number, month: number, day: number): number {
  return year * 10000 + (month + 1) * 100 + day;
}

/** Shared, compact Date & DateTime picker with calendar popover and time selector. */
export function DatePicker({
  label,
  value,
  onChange,
  mode = "datetime",
  placeholder,
  required,
  disabled,
  error,
  hint,
  variant = "light",
  min,
  max,
  containerClassName = "",
  id,
}: DatePickerProps) {
  const generatedId = useId();
  const controlId = id || generatedId;

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const parsedValue = useMemo(() => parseDateValue(value), [value]);
  const parsedMin = useMemo(() => (min ? parseDateValue(min) : null), [min]);
  const parsedMax = useMemo(() => (max ? parseDateValue(max) : null), [max]);

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  }>({ top: 0, left: 0 });

  const now = new Date();
  const [viewYear, setViewYear] = useState(
    parsedValue?.year ?? now.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    parsedValue?.month ?? now.getMonth()
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (parsedValue && open) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [open, parsedValue]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = 288;
    const estimatedHeight = mode === "datetime" ? 335 : 285;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popoverWidth - 8)
    );

    if (openUpward) {
      setCoords({
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        left,
      });
    } else {
      setCoords({
        top: Math.min(rect.bottom + 6, window.innerHeight - 100),
        left,
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, mode]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const startDate = new Date(viewYear, viewMonth, 1 - firstDayOfMonth);
    const cells: { year: number; month: number; day: number; inMonth: boolean }[] = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + i
      );
      cells.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        day: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const getActiveParts = (): ParsedDateTime => {
    if (parsedValue) return parsedValue;
    const d = new Date();
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      hour24: (d.getHours() + 1) % 24,
      minute: 0,
    };
  };

  const handleSelectDay = (year: number, month: number, day: number) => {
    const base = getActiveParts();
    const next: ParsedDateTime = {
      ...base,
      year,
      month,
      day,
    };
    setViewYear(year);
    setViewMonth(month);
    onChange(serializeDateValue(next, mode));
    if (mode === "date") {
      setOpen(false);
    }
  };

  const handleTimeChange = (hour24: number, minute: number) => {
    const base = getActiveParts();
    onChange(serializeDateValue({ ...base, hour24, minute }, mode));
  };

  const handlePickNow = () => {
    const d = new Date();
    const next: ParsedDateTime = {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      hour24: d.getHours(),
      minute: d.getMinutes(),
    };
    setViewYear(next.year);
    setViewMonth(next.month);
    onChange(serializeDateValue(next, mode));
  };

  const activeParts = parsedValue ?? getActiveParts();
  const currentPeriod: "AM" | "PM" = activeParts.hour24 >= 12 ? "PM" : "AM";
  const currentHour12 = activeParts.hour24 % 12 || 12;

  const update12Hour = (hour12: number, period: "AM" | "PM") => {
    let h24 = hour12 % 12;
    if (period === "PM") h24 += 12;
    handleTimeChange(h24, activeParts.minute);
  };

  const todayKey = toDayKey(now.getFullYear(), now.getMonth(), now.getDate());
  const selectedKey = parsedValue
    ? toDayKey(parsedValue.year, parsedValue.month, parsedValue.day)
    : null;
  const minKey = parsedMin
    ? toDayKey(parsedMin.year, parsedMin.month, parsedMin.day)
    : null;
  const maxKey = parsedMax
    ? toDayKey(parsedMax.year, parsedMax.month, parsedMax.day)
    : null;

  const stateClasses =
    variant === "dark"
      ? error
        ? "border-rose-500 bg-slate-800 text-white focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
        : "border-slate-700 bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
      : error
      ? "border-rose-400 bg-white text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
      : open
      ? "border-blue-500 bg-white text-slate-900 ring-2 ring-blue-500/15"
      : "border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

  return (
    <FormField
      label={label}
      htmlFor={controlId}
      required={required}
      error={error}
      hint={hint}
      variant={variant}
      className={containerClassName}
    >
      <div className="relative">
        <button
          ref={triggerRef}
          id={controlId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={Boolean(error)}
          onClick={() => {
            if (disabled) return;
            setOpen((prev) => !prev);
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${stateClasses}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Calendar
              className={`h-4 w-4 shrink-0 ${
                error
                  ? "text-rose-500"
                  : parsedValue
                  ? "text-blue-600"
                  : "text-slate-400"
              }`}
            />
            <span
              className={`truncate ${
                parsedValue
                  ? variant === "dark"
                    ? "text-white"
                    : "text-slate-900"
                  : "text-slate-400"
              }`}
            >
              {parsedValue
                ? formatReadableDateTime(parsedValue, mode)
                : placeholder ||
                  (mode === "datetime" ? "Select date & time" : "Select date")}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-1">
            {parsedValue && !disabled && (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear date"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange("");
                  }
                }}
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                open ? "rotate-180 text-blue-600" : ""
              }`}
            />
          </span>
        </button>
      </div>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={label || "Choose date and time"}
            style={{
              position: "fixed",
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: 288,
              zIndex: 80,
            }}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/15"
          >
            {/* Compact Selected Summary Strip */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-900 px-3 py-2 text-white">
              <span className="truncate text-xs font-semibold text-slate-100">
                {parsedValue
                  ? formatReadableDateTime(parsedValue, mode)
                  : mode === "datetime"
                  ? "Pick date & time"
                  : "Pick date"}
              </span>
              <button
                type="button"
                onClick={handlePickNow}
                className="shrink-0 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-blue-300 transition hover:bg-blue-600 hover:text-white"
              >
                {mode === "datetime" ? "Now" : "Today"}
              </button>
            </div>

            {/* Calendar Month Navigation & Grid */}
            <div className="px-3 pb-2.5 pt-2.5">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-bold tracking-wide text-slate-900">
                  {MONTHS_LONG[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={goNextMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold uppercase text-slate-400">
                {WEEKDAYS.map((wd) => (
                  <span key={wd} className="py-1">
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5">
                {calendarDays.map((cell, idx) => {
                  const key = toDayKey(cell.year, cell.month, cell.day);
                  const isSelected = selectedKey === key;
                  const isToday = todayKey === key;
                  const isDisabled =
                    (minKey !== null && key < minKey) ||
                    (maxKey !== null && key > maxKey);

                  return (
                    <button
                      key={`${key}-${idx}`}
                      type="button"
                      disabled={isDisabled}
                      onClick={() =>
                        handleSelectDay(cell.year, cell.month, cell.day)
                      }
                      className={`flex h-7 w-full items-center justify-center rounded-lg text-xs font-medium transition ${
                        isDisabled
                          ? "cursor-not-allowed text-slate-300"
                          : isSelected
                          ? "bg-blue-600 font-semibold text-white shadow-xs"
                          : isToday
                          ? "bg-blue-50 font-semibold text-blue-700 ring-1 ring-blue-300 hover:bg-blue-100"
                          : cell.inMonth
                          ? "text-slate-700 hover:bg-slate-100"
                          : "text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Time Row */}
            {mode === "datetime" && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  Time
                </span>

                <div className="flex items-center gap-1">
                  <select
                    aria-label="Hour"
                    value={currentHour12}
                    onChange={(e) =>
                      update12Hour(Number(e.target.value), currentPeriod)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                      <option key={h} value={h}>
                        {pad2(h)}
                      </option>
                    ))}
                  </select>

                  <span className="text-xs font-bold text-slate-400">:</span>

                  <select
                    aria-label="Minute"
                    value={activeParts.minute}
                    onChange={(e) =>
                      handleTimeChange(
                        activeParts.hour24,
                        Number(e.target.value)
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500"
                  >
                    {Array.from({ length: 60 }, (_, m) => m).map((m) => (
                      <option key={m} value={m}>
                        {pad2(m)}
                      </option>
                    ))}
                  </select>

                  <div className="ml-0.5 flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                    {(["AM", "PM"] as const).map((period) => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => update12Hour(currentHour12, period)}
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold transition ${
                          currentPeriod === period
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Compact Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs font-medium text-slate-500 transition hover:text-rose-600"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-blue-600"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </FormField>
  );
}
