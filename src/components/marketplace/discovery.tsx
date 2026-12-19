"use client";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ShoppingBag,
  UserRound,
  Heart,
  Star,
  Flame,
  Gamepad2,
  Scale,
  House,
  Store as Shop,
  BadgePercent,
  Bike,
  Clock3,
  QrCode,
} from "lucide-react";
import { useJam } from "@/lib/state";
import { useShell } from "../shell";
import { STORES, storeImage, storeHref, type Store } from "@/lib/data";
import { isDemoMode } from "@/lib/demo";
import { fa, norm, tomanT } from "@/lib/format";

export function CityHeader() {
  const path = usePathname();
  const { cartCount, addrs, selectedAddr } = useJam();
  const { openAddress } = useShell();
  const address = addrs.find((a) => a.id === selectedAddr);
  const demoStores = isDemoMode() ? STORES : [];
  const links = [
    ["/", "خانه", House],
    ["/search", "فروشگاه‌ها", Shop],
    ["/discounts", "تخفیف‌ها", BadgePercent],
    ["/compare", "مقایسه قیمت", Scale],
    ["/map", "نقشه", MapPin],
    ["/play", "بازی و جایزه", Gamepad2],
    ["/studio", "منوی دیجیتال", QrCode],
    ["/business", "ثبت کسب‌وکار", Shop],
  ] as const;
  const active = (href: string) =>
    href === "/"
      ? path === "/"
      : href === "/search"
        ? path.startsWith("/search")
        : path.startsWith(href);
  return (
    <div className="city-top">
      <div className="city-width city-bar">
        <Link href="/" className="city-brand">
          <svg width="43" height="46" viewBox="0 0 48 50" aria-hidden>
            <path
              d="M14 17C13 -1 35 -1 34 17"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M5 17Q5 12 11 12H37Q43 12 43 17L45 36Q46 45 37 45H11Q2 45 3 36Z"
              fill="currentColor"
            />
            <path
              d="M15 26Q24 39 33 26"
              stroke="white"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          جم‌لایف
        </Link>
        <button className="city-location" onClick={() => openAddress()}>
          <MapPin size={18} />
          <span>{address ? "جم، " + address.title : "شهر جم"}</span>
          <ChevronDown size={15} />
        </button>
        <div className="city-header-search">
          <CitySearch stores={demoStores} />
        </div>
        <div className="city-actions">
          <Link href="/profile" className="city-user" aria-label="حساب کاربری">
            <UserRound size={20} />
            <span>ورود | حساب کاربری</span>
          </Link>
          <Link href="/cart" aria-label="سبد خرید" className="city-bag">
            <ShoppingBag size={22} />
            {cartCount > 0 && <b>{fa(cartCount)}</b>}
          </Link>
        </div>
      </div>
      <div className="city-nav-wrap">
        <nav className="city-width city-nav" aria-label="ناوبری اصلی">
          {links.map(([href, label, Icon]) => (
            <Link
              href={href}
              key={`${href}-${label}`}
              aria-current={active(href) ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
const cats = [
  ["رستوران", "cat=restaurant"],
  ["کافه", "q=کافه"],
  ["سوپرمارکت", "cat=market"],
  ["شیرینی و نان", "cat=pastry"],
  ["پوشاک", "cat=fashion"],
  ["لوازم خانگی", "cat=home"],
  ["خدمات", "cat=services"],
  ["هایپرمارکت", "cat=hyper"],
  ["همه دسته‌ها", ""],
];
export function CityDiscovery({
  stores,
  demo,
}: {
  stores: Store[];
  demo: boolean;
}) {
  const { favs, toggleFav } = useJam();
  const [offset, setOffset] = useState(0);
  const covers: Record<string, string> = {
    s3: "/shop0.webp",
    s2: "/shop1.webp",
    s1: "/shop2.webp",
    s4: "/shop3.webp",
  };
  const rank = (s: Store) =>
    demo ? Object.keys(covers).indexOf(s.id) >>> 0 : 0;
  const sorted = [...stores].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      Number(!!b.featured) - Number(!!a.featured) ||
      b.rating - a.rating,
  );
  const shown = [...sorted.slice(offset), ...sorted.slice(0, offset)].slice(
    0,
    4,
  );
  return (
    <div className="city-width city-main">
      <section className="city-hero">
        {/* Hero art is the home LCP; preload the variant that the breakpoint uses. */}
        <link
          rel="preload"
          as="image"
          href="/media/jam-town.webp"
          media="(min-width: 721px)"
        />
        <link
          rel="preload"
          as="image"
          href="/media/jam-town.webp"
          media="(max-width: 720px)"
        />
        <div className="city-art" aria-hidden="true" />
        <div className="city-copy">
          <h1>
            همه‌ی جم، <em>توی جیبته!</em>
          </h1>
          <p>
            از غذا و خرید روزانه تا خدمات محلی؛ همه را یک‌جا در جم‌لایف پیدا کن.
          </p>
          <Link href="/search" className="btn btn-primary city-hero-cta">
            شروع خرید <ChevronLeft size={20} />
          </Link>
          <div className="city-trends">
            <span>پرطرفدار:</span>
            {["پیتزا", "قهوه", "برگر", "سوپرمارکت"].map((t) => (
              <Link key={t} href={"/search?q=" + t}>
                {t}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <nav className="city-cats" aria-label="دسته‌بندی‌ها">
        {cats.map(([name, q], i) => (
          <Link key={name} href={q ? "/search?" + q : "/search"}>
            <img
              loading="lazy"
              decoding="async"
              alt=""
              width="82"
              height="82"
              src={`/media/category-${i}.webp`}
            />
            {name}
          </Link>
        ))}
      </nav>
      <div className="city-line">
        <h2>
          <Flame className="city-fire" />
          {demo ? "محبوب‌ترین‌های جم" : "کسب‌وکارهای جم"}
        </h2>
        <div>
          <Link href="/search">
            مشاهده همه
            <ChevronLeft />
          </Link>
          {stores.length > 4 && (
            <>
              <button
                aria-label="قبلی"
                onClick={() =>
                  setOffset((offset + stores.length - 1) % stores.length)
                }
              >
                <ChevronRight />
              </button>
              <button
                aria-label="بعدی"
                onClick={() => setOffset((offset + 1) % stores.length)}
              >
                <ChevronLeft />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="city-shops" aria-live="polite">
        {shown.map((s) => (
          <article key={s.id}>
            <Link href={storeHref(s)}>
              <div
                className="city-photo"
                style={
                  storeImage(s)
                    ? {
                        backgroundImage: `url("${(demo && covers[s.id]) || storeImage(s)}")`,
                      }
                    : {}
                }
              >
                {!storeImage(s) && <Shop />}
                {s.discount > 0 && <b>{fa(s.discount)}٪ تخفیف</b>}
              </div>
              <div className="city-info">
                <strong>
                  {s.featured && (
                    <Star
                      size={16}
                      fill="currentColor"
                      aria-label="برگزیده جم لایف"
                    />
                  )}
                  {s.name}
                </strong>
                {s.rating > 0 && (
                  <span>
                    <Star size={15} fill="currentColor" />
                    {s.rating.toLocaleString("fa-IR")}
                  </span>
                )}
              </div>
              <p>{s.tagline}</p>
              {s.api && (s.verified || s.featured) && (
                <p>
                  {s.verified ? "هویت تأییدشده " : ""}
                  {s.featured ? " · برگزیده جم لایف" : ""}
                </p>
              )}
              {!s.api && (
                <footer>
                  <Clock3 size={16} />
                  {fa(s.prep)} دقیقه <Bike size={18} />
                  {s.km.toLocaleString("fa-IR")} کیلومتر
                </footer>
              )}
            </Link>
            <button
              aria-label={"علاقه‌مندی " + s.name}
              aria-pressed={favs.includes(s.id)}
              onClick={() => toggleFav(s.id)}
            >
              <Heart
                size={19}
                fill={favs.includes(s.id) ? "currentColor" : "none"}
              />
            </button>
          </article>
        ))}
      </div>
      {demo && (
        <p className="sample-note">
          فروشگاه‌ها، قیمت‌ها و امتیازها نمونه‌اند. ستاره نشان برگزیدهٔ جم‌لایف
          است.
        </p>
      )}
      <div className="cp-controls quick-city">
        <Link href="/discounts">
          <Gamepad2 size={19} />
          سکه و تخفیف بازی
        </Link>
        <Link href="/studio">
          <QrCode size={19} />
          ساخت منوی دیجیتال
        </Link>
        <Link href="/search?f=discount">
          <BadgePercent size={19} />
          تخفیف‌ها
        </Link>
        <Link href="/compare">
          <Scale size={19} />
          مقایسه قیمت
        </Link>
        {
          <Link href="/map">
            <MapPin size={19} />
            نقشه فروشگاه‌ها
          </Link>
        }
        <Link href="/business">
          <Shop size={19} />
          ثبت کسب‌وکار
        </Link>
      </div>
    </div>
  );
}

function CitySearch({ stores }: { stores: Store[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [index, highlight] = useState(-1);
  const q = norm(text.trim());
  const hits =
    !open || !q
      ? []
      : stores
          .flatMap((s) => {
            const match = s.products.find(
              (p) => p.available && norm(p.name).includes(q),
            );
            if (!match && !norm(s.name + " " + s.tagline).includes(q))
              return [];
            return [
              {
                href: storeHref(s),
                title: match?.name || s.name,
                detail: match
                  ? `${s.name} · ${tomanT(match.price)}`
                  : s.tagline,
                retail: s.retail,
              },
            ];
          })
          .slice(0, 4);
  const entries = hits.length
    ? [
        ...hits,
        ...(hits.some((h) => h.retail)
          ? [
              {
                href: "/compare?q=" + encodeURIComponent(q),
                title: "مقایسه قیمت «" + text + "»",
                detail: "همه فروشگاه‌ها",
              },
            ]
          : []),
      ]
    : [];
  return (
    <div
      className="city-lookup"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <form
        role="search"
        action="/search"
        onSubmit={(event) => {
          event.preventDefault();
          router.push(
            entries[index]?.href ||
              (q ? "/search?q=" + encodeURIComponent(text.trim()) : "/search"),
          );
          setOpen(false);
        }}
      >
        <Search size={23} />
        <input
          id="city-query"
          name="q"
          role="combobox"
          aria-label="جست‌وجو"
          aria-autocomplete="list"
          aria-controls="city-hits"
          aria-expanded={!!entries.length}
          aria-activedescendant={entries[index] ? `hit-${index}` : undefined}
          autoComplete="off"
          maxLength={120}
          placeholder="جست‌وجوی فروشگاه، غذا یا محصول..."
          value={text}
          onFocus={() => {
            setOpen(true);
            highlight(-1);
          }}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            highlight(-1);
          }}
          onKeyDown={(e) => {
            if (!entries.length || !["ArrowDown", "ArrowUp"].includes(e.key))
              return;
            e.preventDefault();
            highlight(
              e.key === "ArrowDown"
                ? (index + 1) % entries.length
                : index <= 0
                  ? entries.length - 1
                  : index - 1,
            );
          }}
        />
        <button>جست‌وجو</button>
      </form>
      <div
        role="listbox"
        id="city-hits"
        aria-label="پیشنهادها"
        hidden={!entries.length}
      >
        {entries.map((hit, i) => (
          <Link
            href={hit.href}
            key={hit.href}
            role="option"
            aria-selected={index === i}
            id={`hit-${i}`}
            onMouseDown={(e) => e.preventDefault()}
          >
            <b>{hit.title}</b>
            <small>{hit.detail}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}
