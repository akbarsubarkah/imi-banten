"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarDays,
  FileText,
  Flag,
  Inbox,
  Loader2,
  Newspaper,
  QrCode,
  ShieldCheck,
  Ticket,
  Trophy,
  UserCog,
  Users,
  Zap,
} from "lucide-react";
import type { AutocompleteIcon, AutocompleteItem } from "@/app/api/search/autocomplete/route";
import { cn } from "@/lib/utils";

const ICONS: Record<AutocompleteIcon, typeof Newspaper> = {
  news: Newspaper,
  event: CalendarDays,
  trophy: Trophy,
  staff: Users,
  kis: Ticket,
  oneday: Zap,
  officer: ShieldCheck,
  scan: QrCode,
  partner: Building2,
  letter: FileText,
  message: Inbox,
  user: UserCog,
  club: Flag,
};

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (q.length < 2) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="bg-red/25 px-0.5 text-red-2">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export function SmartAutocomplete({
  scope,
  name,
  value,
  defaultValue = "",
  onValueChange,
  onSelectItem,
  onAfterNavigate,
  navigateOnSelect = false,
  submitOnSelect = false,
  placeholder = "Cari…",
  autoFocus = false,
  ariaLabel,
  className,
  inputClassName,
  dropdownClassName,
}: {
  scope: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (val: string) => void;
  onSelectItem?: (item: AutocompleteItem) => void;
  onAfterNavigate?: () => void;
  navigateOnSelect?: boolean;
  submitOnSelect?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
  dropdownClassName?: string;
}) {
  const router = useRouter();
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(defaultValue);
  const query = isControlled ? value : internalVal;

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AutocompleteItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [fetchedQuery, setFetchedQuery] = useState("");

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setQueryValue = (next: string) => {
    if (!isControlled) setInternalVal(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    if (!isControlled) setInternalVal(defaultValue);
  }, [defaultValue, isControlled]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  // Tutup dropdown saat klik di luar area pencarian
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Debounce 300ms untuk mengambil rekomendasi real-time dari database
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setItems([]);
      setLoading(false);
      setFetchedQuery("");
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search/autocomplete?scope=${encodeURIComponent(scope)}&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!res.ok) {
          setItems([]);
        } else {
          const data = (await res.json()) as { items?: AutocompleteItem[] };
          setItems(Array.isArray(data.items) ? data.items : []);
        }
        setFetchedQuery(trimmed);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setItems([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, scope]);

  const handlePick = (item: AutocompleteItem) => {
    setOpen(false);
    setActiveIndex(-1);
    if (onSelectItem) {
      onSelectItem(item);
      return;
    }
    if (navigateOnSelect && item.href) {
      onAfterNavigate?.();
      router.push(item.href);
      return;
    }
    setQueryValue(item.value);
    if (submitOnSelect) {
      window.requestAnimationFrame(() => {
        const form = inputRef.current?.form;
        if (form) form.requestSubmit();
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!open || items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && items[activeIndex]) {
      e.preventDefault();
      handlePick(items[activeIndex]);
    }
  };

  const showDropdown = open && query.trim().length >= 2;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={query}
          autoComplete="off"
          role="combobox"
          aria-controls={listboxId}
          aria-label={ariaLabel ?? placeholder}
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQueryValue(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={cn(loading ? "pr-7" : "", inputClassName)}
        />
        {loading && (
          <Loader2
            aria-hidden
            className="pointer-events-none absolute right-2 h-3.5 w-3.5 animate-spin text-red"
          />
        )}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className={cn(
            "absolute left-0 right-0 top-[calc(100%+6px)] z-[80] max-h-[340px] min-w-[260px] overflow-y-auto border border-white/15 bg-[#0c0e13] shadow-[0_20px_50px_rgba(0,0,0,0.8)]",
            dropdownClassName
          )}
        >
          {loading && items.length === 0 ? (
            <div className="flex items-center gap-2 px-3.5 py-3 text-[12px] text-white/50">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-red" />
              <span>Mencari rekomendasi…</span>
            </div>
          ) : items.length > 0 ? (
            <ul className="divide-y divide-white/6">
              {items.map((item, idx) => {
                const Icon = ICONS[item.icon] ?? Newspaper;
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handlePick(item);
                      }}
                      className={cn(
                        "flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition",
                        active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                      )}
                    >
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center border border-white/10 bg-white/[0.03] text-red">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-500 text-white">
                          <HighlightMatch text={item.title} query={query} />
                        </span>
                        {item.subtitle && (
                          <span className="mt-0.5 block truncate text-[11px] text-white/45">
                            <HighlightMatch text={item.subtitle} query={query} />
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 shrink-0 border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em] text-white/55">
                        {item.category}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : fetchedQuery === query.trim() ? (
            <div className="px-3.5 py-3 text-[12px] text-white/45">
              Tidak ada data yang cocok untuk &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
