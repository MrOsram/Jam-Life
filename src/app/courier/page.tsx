"use client";
import { useEffect, useState } from "react";
import { send } from "@/components/position";
export default function Courier() {
  const [sharing, start] = useState(false),
    [note, tell] = useState("");
  useEffect(() => {
    if (!sharing) return;
    const key = location.hash.slice(1);
    let alive = true;
    function fail() {
      if (alive) {
        start(false);
        tell("دسترسی به موقعیت، ارتباط یا اعتبار لینک را بررسی کنید.");
      }
    }
    if (!key || !navigator.geolocation) {
      fail();
      return;
    }
    const update = () =>
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          if (!alive) return;
          try {
            await send(key, "update", p.coords);
            if (alive)
              tell("ارسال شد · " + new Date().toLocaleTimeString("fa-IR"));
          } catch {
            fail();
          }
        },
        fail,
        { timeout: 10000, enableHighAccuracy: true },
      );
    const stop = () => {
      alive = false;
      clearInterval(t);
      fetch("/api/position", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, action: "stop" }),
        keepalive: true,
      }).catch(() => {});
    };
    const t = setInterval(update, 12000);
    update();
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      window.removeEventListener("pagehide", stop);
    };
  }, [sharing]);
  return (
    <section className="city-width compare">
      <h1>اشتراک موقعیت پیک</h1>
      <p>
        فقط در صورت شناخت فرستنده تأیید کنید. دارندگان لینک می‌توانند موقعیت
        دقیق شما را تا پایان نشست ۳۰ دقیقه‌ای ببینند. با باز بودن صفحه، هر ۱۲
        ثانیه مختصات به‌روز می‌شود و آخرین نقطه حداکثر یک دقیقه در حافظهٔ سرور
        می‌ماند.
      </p>
      <article>
        <button
          aria-pressed={sharing}
          onClick={() => {
            tell(sharing ? "اشتراک قطع شد." : "در انتظار دسترسی…");
            start(!sharing);
          }}
        >
          {sharing ? "قطع اشتراک موقعیت" : "اجازه و شروع اشتراک"}
        </button>
        <span role="status">{note}</span>
      </article>
    </section>
  );
}
