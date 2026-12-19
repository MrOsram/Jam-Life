"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Search, X, ArrowLeft, ShoppingBag } from "lucide-react";
import { fa, norm } from "@/lib/format";

export function OrdersEmpty() {
  return (
    <section className="card jl-empty">
      <img loading="lazy" decoding="async" src="/media/order-bag.webp" alt="" width="232" />
      <h2>هنوز سفارشی ثبت نکرده‌اید</h2>
      <p>
        از فروشگاه‌های جم سفارش دهید؛ وضعیت سفارش‌ها اینجا نمایش داده می‌شود.
      </p>
      <Link href="/" className="btn btn-primary">
        <ShoppingBag size={18} />
        شروع خرید
        <ArrowLeft size={17} />
      </Link>
      <Link href="/search?f=saved" className="link">
        مشاهده علاقه‌مندی‌ها
      </Link>
    </section>
  );
}

export function OrderBrowser<T>({
  active,
  past,
  text,
  render,
}: {
  active: T[];
  past: T[];
  text: (item: T) => string;
  render: (item: T, repeat: boolean) => ReactNode;
}) {
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const terms = norm(query).split(" ");
  const matches = (row: T) => {
    const value = norm(text(row));
    return terms.every((t) => value.includes(t));
  };
  const groups = [active.filter(matches), past.filter(matches)];
  const counts = [
    groups[0].length + groups[1].length,
    groups[0].length,
    groups[1].length,
  ];
  return (
    <>
      <div className="jl-order-tools">
        <div>
          {["همه", "فعال", "قبلی"].map((label, i) => (
            <button
              key={label}
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
            >
              {label} <span>{fa(counts[i])}</span>
            </button>
          ))}
        </div>
        <label>
          <Search size={19} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="شماره سفارش، فروشگاه یا محصول"
            aria-label="جست‌وجو در سفارش‌ها"
          />
          {query && (
            <button aria-label="پاک کردن" onClick={() => setQuery("")}>
              <X size={18} />
            </button>
          )}
        </label>
      </div>
      <div aria-live="polite">
        {!counts[tab] && (
          <section className="card jl-empty">
            <h2>
              {query
                ? "سفارشی پیدا نشد"
                : tab === 1
                  ? "سفارش فعالی ندارید"
                  : "سفارش قبلی ندارید"}
            </h2>
            <button
              className="btn btn-soft"
              onClick={() => {
                setQuery("");
                setTab(0);
              }}
            >
              همه سفارش‌ها
            </button>
          </section>
        )}
        {groups.map(
          (rows, i) =>
            rows.length > 0 &&
            (!tab || tab === i + 1) && (
              <section key={i} className="jl-section">
                <h2>{i ? "سفارش‌های قبلی" : "سفارش‌های فعال"}</h2>
                <div className="card">
                  {rows.map((row) => render(row, i === 1))}
                </div>
              </section>
            ),
        )}
      </div>
    </>
  );
}
