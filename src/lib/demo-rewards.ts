import { useEffect, useState } from "react";
import type { Order } from "./state";
export function useDemoCoins(orders: Order[]) {
  const [earned, set] = useState(0);
  useEffect(() => {
    function refresh() {
      try {
        const best = Number(localStorage.getItem("jam.chop.v1.chopBest")) || 0;
        const trophies =
          Number(
            JSON.parse(localStorage.getItem("isfahan.cityplay.v10") || "{}")
              ?.trophies,
          ) || 0;
        const cups = Math.max(
          trophies,
          Number(localStorage.getItem("jam.peak")) || 0,
        );
        localStorage.setItem("jam.peak", String(cups));
        set(Math.min(80000, Math.max(0, Math.floor(best * 100 + cups * 10))));
      } catch {
        set(0);
      }
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("jam-record", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("jam-record", refresh);
    };
  }, []);
  return Math.max(
    0,
    earned -
      orders.filter(active).reduce((total, o) => total + (o.coins || 0), 0),
  );
}
function active(o: Order) {
  return !["refunded", "canceled", "rejected"].includes(o.status);
}
export function unlocked(sid: string, orders: Order[]) {
  const last = orders.find((o) => o.sid === sid && active(o));
  return (
    !!last &&
    last.status === "done" &&
    !last.totals.discount &&
    last.totals.items >= 200000
  );
}
