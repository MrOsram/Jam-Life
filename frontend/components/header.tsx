"use client";

import PlayLink from "./play-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { CATS } from "@/lib/data";
import { useJam } from "@/lib/state";
import { fa } from "@/lib/format";
import { useServerRole } from "@/lib/subscriptions-api";
import { useShell } from "./shell";
import Ic from "./icons";

/* PHASE 1 desktop header: logo, address, expandable search, orders, cart,
   account. Categories live behind the menu button instead of a second row. */
export default function Header() {
  const router = useRouter();
  const { cartCount, addrs, selectedAddr } = useJam();
  const { openAddress } = useShell();
  const role = useServerRole();
  const isAdmin = role === "admin";
  const [q, setQ] = useState("");

  const addr = useMemo(
    () => addrs.find((a) => a.id === selectedAddr) ?? addrs[0],
    [addrs, selectedAddr],
  );

  const submitSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = q.trim();
    e.currentTarget.querySelector("input")?.blur();
    router.push(`/search${value ? `?q=${encodeURIComponent(value)}` : ""}`);
  };

  return (
    <>
      <header className="app-header" id="hdr">
        <div className="app-header-in app-header-desktop">
          <details className="app-cat-menu">
            <summary className="app-cat-trigger">
              <Ic n="grid" c="sm" />
              <span>دسته‌بندی</span>
              <Ic n="chevD" c="sm" />
            </summary>
            <div className="app-cat-panel" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) e.currentTarget.closest("details")?.removeAttribute("open"); }}>
              <div className="app-cat-panel-head">
                <b>چه چیزی نیاز دارید؟</b>
                <Link href="/search">همهٔ کسب‌وکارها <Ic n="arrowL" c="sm" /></Link>
              </div>
              <div className="app-cat-grid">
                {CATS.map((c) => (
                  <Link key={c.id} href={`/search?cat=${c.id}`}>
                    <Ic n={c.icon} />
                    <span>
                      <b>{c.name}</b>
                      <small>{c.sub}</small>
                    </span>
                    <Ic n="chevL" c="sm" />
                  </Link>
                ))}
              </div>
              <div className="app-cat-links">
                <Link href="/search?f=discount"><Ic n="tag" c="sm" /> پیشنهادهای امروز</Link>
                <Link href="/subscriptions">اشتراک‌ها</Link>
                <Link href="/club">باشگاه</Link>
                <PlayLink />
              </div>
            </div>
          </details>

          <Link href="/" className="app-logo" aria-label="جم لایف، صفحهٔ اصلی">
            <span className="jam-wordmark life-logotype">جم <span>لایف</span></span>
            <span className="app-logo-tag">زندگی، نزدیک‌تر</span>
          </Link>

          <button type="button" className="app-addr" onClick={openAddress} aria-label="انتخاب آدرس تحویل">
            <Ic n="pin" />
            <span className="app-addr-copy">
              <span className="k">ارسال به</span>
              <span className="v ellipsis">{addr ? `${addr.title} · ${addr.text}` : "انتخاب آدرس"}</span>
            </span>
            <Ic n="chevD" c="sm" />
          </button>

          <form className="app-search app-header-search" role="search" onSubmit={submitSearch}>
            <Ic n="search" c="s-ic" />
            <input
              id="hs"
              type="search"
              autoComplete="off"
              placeholder="جست‌وجو در جم"
              aria-label="جست‌وجو"
              name="q"
              maxLength={200}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </form>

          <div className="app-header-actions">
            <div className="desktop-play"><PlayLink /></div>
            <Link href="/orders" className="app-icon-btn" aria-label="سفارش‌ها" title="سفارش‌ها">
              <Ic n="list" />
            </Link>
            <Link href="/cart" className="app-icon-btn" aria-label={`سبد خرید، ${fa(cartCount)} کالا`} title="سبد خرید">
              <Ic n="cart" />
              {cartCount > 0 ? <span className="app-count">{fa(cartCount)}</span> : null}
            </Link>
            <Link href="/profile" className="app-avatar" aria-label={isAdmin ? "حساب من، مدیر" : "حساب من"} title="حساب من">
              <Ic n="user" />
            </Link>
          </div>
        </div>

        <div className="app-header-in app-header-mobile">
          <Link href="/" className="app-logo" aria-label="جم لایف، صفحهٔ اصلی">
            <span className="jam-wordmark life-logotype">جم <span>لایف</span></span>
          </Link>
          <button type="button" className="app-addr" onClick={openAddress} aria-label="انتخاب آدرس تحویل">
            <Ic n="pin" c="sm" />
            <span className="v ellipsis">{addr ? `${addr.title} · ${addr.text}` : "انتخاب آدرس"}</span>
            <Ic n="chevD" c="sm" />
          </button>
          <Link href="/cart" className="app-icon-btn app-cart-btn" aria-label={`سبد خرید، ${fa(cartCount)} کالا`} title="سبد خرید">
            <Ic n="cart" />
            {cartCount > 0 ? <span className="app-count">{fa(cartCount)}</span> : null}
          </Link>
        </div>
      </header>

      <div className="app-mobile-search">
        <Link href="/search" className="app-search-launch" aria-label="باز کردن جست‌وجو">
          <Ic n="search" c="s-ic" />
          <span>جست‌وجو در جم؛ غذا، فروشگاه یا محصول</span>
        </Link>
      </div>
    </>
  );
}
