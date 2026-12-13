"use client";

/* PHASE 1 · Global shell contract.
   One owner for the search overlay, address sheet and the bottom-stack state
   shared by the header, bottom navigation and cart dock. */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATS } from "@/lib/data";
import { useJam } from "@/lib/state";
import Ic from "./icons";

type ShellCtx = {
  searchOpen: boolean;
  addressOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  openAddress: () => void;
  closeAddress: () => void;
};

const Ctx = createContext<ShellCtx | null>(null);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);

  const openSearch = useCallback(() => { setAddressOpen(false); setSearchOpen(true); }, []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openAddress = useCallback(() => { setSearchOpen(false); setAddressOpen(true); }, []);
  const closeAddress = useCallback(() => setAddressOpen(false), []);

  const value = useMemo(
    () => ({ searchOpen, addressOpen, openSearch, closeSearch, openAddress, closeAddress }),
    [searchOpen, addressOpen, openSearch, closeSearch, openAddress, closeAddress],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <SearchOverlay />
      <AddressSheet />
    </Ctx.Provider>
  );
}

export function useShell() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShell must be used inside ShellProvider");
  return ctx;
}

/* Lock background scrolling while a layer is open and close on Escape. */
function useLayer(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
}

const RECENT_KEY = "jam.recent-searches.v1";

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function SearchOverlay() {
  const { searchOpen, closeSearch } = useShell();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

  useLayer(searchOpen, closeSearch);

  useEffect(() => {
    if (!searchOpen) return;
    setRecent(readRecent());
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(id);
  }, [searchOpen]);

  const remember = useCallback((q: string) => {
    const next = [q, ...readRecent().filter((x) => x !== q)].slice(0, 6);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage is optional */
    }
    setRecent(next);
  }, []);

  const submit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      if (q) remember(q);
      closeSearch();
      router.push(`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    },
    [query, remember, closeSearch, router],
  );

  if (!searchOpen) return null;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="جست‌وجو در جم">
      <div className="search-overlay-in">
        <div className="search-overlay-top">
          <button type="button" className="app-icon-btn" onClick={closeSearch} aria-label="بستن جست‌وجو">
            <Ic n="x" />
          </button>
          <form id="shell-search-form" className="app-search app-search-lg" role="search" onSubmit={submit}>
            <Ic n="search" c="s-ic" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو در جم؛ غذا، فروشگاه یا محصول"
              aria-label="جست‌وجو"
              name="q"
              autoComplete="off"
              maxLength={200}
            />
          </form>
          <button type="submit" form="shell-search-form" className="btn btn-primary search-overlay-submit">
            جست‌وجو
          </button>
        </div>

        {recent.length > 0 && (
          <section className="search-overlay-section" aria-labelledby="recent-title">
            <div className="search-overlay-head">
              <h2 id="recent-title">جست‌وجوهای اخیر</h2>
              <button
                type="button"
                className="link"
                onClick={() => {
                  try { localStorage.removeItem(RECENT_KEY); } catch { /* optional */ }
                  setRecent([]);
                }}
              >
                پاک کردن
              </button>
            </div>
            <div className="chips">
              {recent.map((r) => (
                <button key={r} type="button" className="chip" onClick={() => setQuery(r)}>{r}</button>
              ))}
            </div>
          </section>
        )}

        <section className="search-overlay-section" aria-labelledby="cats-title">
          <div className="search-overlay-head">
            <h2 id="cats-title">دسته‌بندی‌ها</h2>
          </div>
          <div className="search-cat-grid">
            {CATS.map((c) => (
              <Link key={c.id} href={`/search?cat=${c.id}`} className="search-cat" onClick={closeSearch}>
                <span className="search-cat-ic"><Ic n={c.icon} /></span>
                <b>{c.name}</b>
                <small>{c.sub}</small>
              </Link>
            ))}
          </div>
        </section>

        <p className="search-overlay-hint">
          برای دیدن همهٔ فروشگاه‌ها <Link href="/search" onClick={closeSearch}>صفحهٔ جست‌وجو</Link> را باز کنید.
        </p>
      </div>
    </div>
  );
}

function AddressSheet() {
  const { addressOpen, closeAddress } = useShell();
  const { addrs, selectedAddr, addAddress, selectAddress, toast } = useJam();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");

  useLayer(addressOpen, closeAddress);

  useEffect(() => {
    if (addressOpen) {
      setAdding(false);
      setErr("");
    }
  }, [addressOpen]);

  if (!addressOpen) return null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      setErr("عنوان و نشانی را کامل کنید.");
      return;
    }
    const addr = addAddress({ title: title.trim(), text: text.trim() });
    selectAddress(addr.id);
    setTitle("");
    setText("");
    setAdding(false);
    setErr("");
    toast("آدرس ذخیره شد", "ok");
  };

  return (
    <div className="sheet-layer" role="dialog" aria-modal="true" aria-labelledby="address-sheet-title">
      <button type="button" className="sheet-backdrop" aria-label="بستن" onClick={closeAddress} />
      <div className="sheet">
        <div className="sheet-head">
          <h2 id="address-sheet-title">انتخاب آدرس تحویل</h2>
          <button type="button" className="app-icon-btn" onClick={closeAddress} aria-label="بستن">
            <Ic n="x" />
          </button>
        </div>

        <div className="sheet-body">
          {addrs.length === 0 ? (
            <p className="muted sheet-empty">هنوز آدرسی ثبت نشده است. آدرس تحویل را اضافه کنید.</p>
          ) : (
            <ul className="address-list">
              {addrs.map((a) => {
                const active = (selectedAddr ?? addrs[0]?.id) === a.id;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      className={`address-option${active ? " on" : ""}`}
                      aria-pressed={active}
                      onClick={() => { selectAddress(a.id); closeAddress(); toast("آدرس تحویل تغییر کرد", "ok"); }}
                    >
                      <span className="address-pin"><Ic n="pin" /></span>
                      <span className="grow">
                        <b>{a.title}</b>
                        <small>{a.text}</small>
                      </span>
                      {active ? <Ic n="check" c="sm" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {adding ? (
            <form className="address-form" onSubmit={save}>
              <label className="field">
                <span>عنوان</span>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="خانه، محل کار…" maxLength={40} />
              </label>
              <label className="field">
                <span>نشانی کامل</span>
                <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} placeholder="جم، خیابان، کوچه، پلاک" maxLength={300} />
              </label>
              {err ? <p className="err-msg" role="alert">{err}</p> : null}
              <div className="row">
                <button type="submit" className="btn btn-primary">ذخیره آدرس</button>
                <button type="button" className="btn btn-ghost" onClick={() => { setAdding(false); setErr(""); }}>انصراف</button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn btn-soft btn-block" onClick={() => setAdding(true)}>
              <Ic n="plus" c="sm" /> افزودن آدرس جدید
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
