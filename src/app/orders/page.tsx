"use client";

/* سفارش‌های من — فهرست سفارش‌های فعال و قبلی (نسخهٔ نمایشی؛ localStorage) */

import "../customer.css";
import {OrderBrowser, OrdersEmpty} from "@/components/features/order-browser";
import Link from "next/link";
import { Ic } from "@/components/icons";
import { useJam, type Order } from "@/lib/state";
import { ACTIVE_STATUS, STATUS, brandMonogram, store as findStore } from "@/lib/data";
import { ago, fa, tomanT } from "@/lib/format";
import { isDemoMode } from "@/lib/demo";
import { ServerOrdersPage } from "@/components/features/server-orders";

function LocalOrdersPage() {
  const { orders, ready, addToCart, toast } = useJam();

  const mine = [...orders].sort((a, b) => b.placedAt - a.placedAt);
  const act = mine.filter((o) => ACTIVE_STATUS.includes(o.status));
  const past = mine.filter((o) => !ACTIVE_STATUS.includes(o.status));

  const reorder = (o: Order) => {
    o.items.forEach((i) => addToCart(o.sid, i.pid, i.qty));
    toast("به سبد اضافه شد", "ok", { label: "مشاهده سبد", href: "/cart" });
  };

  const row = (o: Order) => {
    const s = findStore(o.sid);
    const st = STATUS[o.status];
    return (
      <Link href={`/order/${o.id}`} className="order-row">
        <span className={`lg tone tone-${s?.tone ?? "restaurant"}`}>
          <span className={`brand-monogram bm-${o.sid}`}>{s ? brandMonogram(s) : "جم"}</span>
        </span>
        <div style={{ minWidth: 0 }}>
          <b>{s?.name ?? o.sid}</b>
          <div className="muted ellipsis" style={{ fontSize: 14 }}>
            {o.items.map((i) => `${fa(i.qty)}× ${i.name}`).join("، ")}
          </div>
          <div className="faint tnum" style={{ fontSize: 14 }}>
            {ago(o.placedAt)} · {o.mode === "pickup" ? "تحویل حضوری" : "ارسال"} · {o.id}
          </div>
        </div>
        <div style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
          <span className={`pill ${st?.c ?? "gray"}`}><span className="dot" />{st?.short ?? o.status}</span>
          <b className="tnum">{tomanT(o.totals.total)}</b>
        </div>
      </Link>
    );
  };

  return (
    <div className="container jl jl-orders">
      <div className="jl-heading"><h1>سفارش‌های من</h1><Link href="/search">مشاهده فروشگاه‌ها <Ic n="chevL" c="sm"/></Link></div>

      {!ready ? (
        <div style={{ minHeight: "30vh" }} />
      ) : !mine.length ? (
        <OrdersEmpty />
      ) : (
        <OrderBrowser active={act} past={past} text={o=>[o.id,findStore(o.sid)?.name,...o.items.map(i=>i.name)].join(' ')}
          render={(o,repeat)=> <div key={o.id} className={repeat?'ux-order-repeat-row':undefined}>
            {row(o)}
            {repeat && <button className="btn btn-soft" onClick={()=>reorder(o)}><Ic n="refresh" c="sm"/>سفارش مجدد</button>}
          </div>}/>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return isDemoMode() ? <LocalOrdersPage /> : <ServerOrdersPage />;
}
