"use client";
import Opinions from "@/components/opinions";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { norm, tomanT, enD } from "@/lib/format";
import type { Offer } from "@/lib/public-menu";
export default function Compare({
  offers,
  demo,
}: {
  offers: (Offer & {
    shop: string;
    href: string;
    id?: string;
    rating?: number;
  })[];
  demo: boolean;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [sku, select] = useState("");
  const [max, limit] = useState("");
  const [stock, toggle] = useState(true);
  const [reverse, flip] = useState(false);
  const products = Array.from(
    new Map(
      offers
        .filter((o) => norm(o.label).includes(norm(query)))
        .map((o) => [o.key, o.label]),
    ),
  );
  const active = products.find(([k]) => k === sku) || products[0];
  const prices = offers
    .filter(
      (o) =>
        o.key === active?.[0] &&
        (!stock || o.available) &&
        (!max || o.price <= Number(max)),
    )
    .sort((a, b) => (reverse ? -1 : 1) * (a.price - b.price));
  const available = prices.filter((o) => o.available).map((o) => o.price);
  const low = Math.min(...available),
    high = Math.max(...available);
  return (
    <section className="compare city-width">
      <h1>مقایسه قیمت</h1>
      <p>
        {demo
          ? "محصولات و قیمت‌ها نمایشی‌اند."
          : "قیمت منو به تومان، بدون هزینه ارسال. تاریخ بررسی قیمت را پیش از خرید ببینید."}
      </p>
      <input
        type="search"
        placeholder="نام، برند یا مدل محصول"
        aria-label="جست‌وجوی محصول"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          select("");
        }}
      />
      <div className="cp-products">
        {products.map(([id, name]) => (
          <button
            key={id}
            aria-pressed={active?.[0] === id}
            onClick={() => select(id)}
          >
            {name}
          </button>
        ))}
      </div>
      {active ? (
        <>
          <h2>{active[1]}</h2>
          <div className="cp-controls">
            <select
              aria-label="مرتب‌سازی"
              onChange={(e) => flip(e.target.value === "desc")}
            >
              <option value="asc">ارزان‌ترین</option>
              <option value="desc">گران‌ترین</option>
            </select>
            <input
              inputMode="numeric"
              value={max}
              placeholder="حداکثر قیمت (تومان)"
              aria-label="حداکثر قیمت"
              onChange={(e) =>
                limit(enD(e.target.value).replace(/\D/g, "").slice(0, 12))
              }
            />
            <label>
              <input
                type="checkbox"
                checked={stock}
                onChange={() => toggle(!stock)}
              />{" "}
              فقط موجود
            </label>
          </div>
          {available.length > 1 && (
            <div className="price-summary" role="status">
              <span>
                کمترین قیمت <b>{tomanT(low)}</b>
              </span>
              <span>
                اختلاف قیمت <b>{tomanT(high - low)}</b>
              </span>
              <span>
                فروشگاه‌های دارای موجودی{" "}
                <b>{available.length.toLocaleString("fa-IR")}</b>
              </span>
            </div>
          )}
          {prices.map((o, i) => (
            <article
              key={o.href + i}
              className={
                o.available && o.price === low && high > low ? "best-price" : ""
              }
            >
              <div>
                <b>
                  {o.shop}{" "}
                  {o.rating ? `· ★ ${o.rating.toLocaleString("fa-IR")}` : ""}
                </b>
                <p>
                  {o.checked
                    ? "آخرین تأیید: " +
                      new Date(o.checked).toLocaleDateString("fa-IR")
                    : "قیمت تأییدنشده"}
                </p>
              </div>
              <strong>{o.available ? tomanT(o.price) : "ناموجود"}</strong>
              <Link href={o.href}>مشاهده فروشگاه</Link>
              {o.id && <Opinions id={o.id} />}
            </article>
          ))}
          {!prices.length && (
            <p>
              فروشگاهی با این شرایط پیدا نشد.{" "}
              <button
                onClick={() => {
                  limit("");
                  toggle(false);
                }}
              >
                حذف محدودیت‌ها
              </button>
            </p>
          )}
        </>
      ) : (
        <p>
          محصول استانداردی برای مقایسه پیدا نشد.{" "}
          {query && (
            <button onClick={() => setQuery("")}>نمایش همه محصولات</button>
          )}
        </p>
      )}
    </section>
  );
}
