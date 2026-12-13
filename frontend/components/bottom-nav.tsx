"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { fa } from "@/lib/format";
import { useActiveOrderCount } from "@/lib/active-orders";
import { useShell } from "./shell";
import Ic from "./icons";

export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  const { openSearch, searchOpen } = useShell();
  const activeOrders = useActiveOrderCount();

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === "/";
    if (href === "/orders") return pathname.startsWith("/orders") || pathname.startsWith("/order/");
    return pathname.startsWith(href);
  };

  return (
    <nav className="app-bottom-nav" id="bnav" aria-label="ناوبری اصلی">
      <div className="app-bottom-nav-in">
        <Link href="/" className={isActive("/", true) ? "on" : ""} aria-current={pathname === "/" ? "page" : undefined}>
          <span className="app-nav-ic"><Ic n="home" /></span>
          <span>خانه</span>
        </Link>

        <button
          type="button"
          className={searchOpen || isActive("/search") ? "on" : ""}
          onClick={openSearch}
          aria-label="جست‌وجو"
          aria-expanded={searchOpen}
        >
          <span className="app-nav-ic"><Ic n="search" /></span>
          <span>جست‌وجو</span>
        </button>

        <Link href="/orders" className={isActive("/orders") ? "on" : ""} aria-current={isActive("/orders") ? "page" : undefined}>
          <span className="app-nav-ic">
            <Ic n="list" />
            {activeOrders > 0 ? <span className="app-count app-nav-badge" aria-label={`${fa(activeOrders)} سفارش فعال`}>{fa(activeOrders)}</span> : null}
          </span>
          <span>سفارش‌ها</span>
        </Link>

        <Link href="/play" className={isActive("/play") ? "on" : ""} aria-current={isActive("/play") ? "page" : undefined}>
          <span className="app-nav-ic"><Ic n="spark" /></span>
          <span>جم‌پلی</span>
        </Link>

        <Link href="/profile" className={isActive("/profile") ? "on" : ""} aria-current={isActive("/profile") ? "page" : undefined}>
          <span className="app-nav-ic"><Ic n="user" /></span>
          <span>پروفایل</span>
        </Link>
      </div>
    </nav>
  );
}
