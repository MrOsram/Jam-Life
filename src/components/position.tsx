"use client";
import { useEffect, useState } from "react";
import { mapProvider } from "@/lib/location";
export async function send(
  key: string,
  action: string,
  coords?: GeolocationCoordinates,
) {
  const r = await fetch("/api/position", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      key,
      action,
      lat: coords?.latitude,
      lon: coords?.longitude,
    }),
  });
  if (!r.ok) throw new Error("offline");
  return r.json();
}
export default function Position({ order }: { order: string }) {
  const id = "jam.location." + order;
  const [key, setKey] = useState(""),
    [note, tell] = useState(""),
    [point, mark] = useState<{ at: number; lat: number; lon: number }>();
  useEffect(() => {
    setKey(sessionStorage.getItem(id) || "");
  }, [id]);
  function reset() {
    sessionStorage.removeItem(id);
    setKey("");
    mark(undefined);
  }
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const poll = () =>
      send(key, "read")
        .then((v) => {
          if (alive) mark(v || undefined);
        })
        .catch(() => {
          if (alive) {
            reset();
            tell("نشست قطع شد یا زمان لینک پایان یافته است.");
          }
        });
    poll();
    const t = setInterval(poll, 6000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [key]);
  return (
    <section className="container reward-strip">
      <b>موقعیت پیک · پیوند خصوصی آزمایشی</b>
      {!key ? (
        <button
          className="btn"
          onClick={async () => {
            try {
              const r = await send("", "new");
              sessionStorage.setItem(id, r.key);
              setKey(r.key);
              tell("");
            } catch {
              tell("ساخت لینک ممکن نشد.");
            }
          }}
        >
          ساخت لینک برای پیک
        </button>
      ) : (
        <>
          <p>
            لینک را فقط برای پیک بفرستید. دارندهٔ لینک به موقعیت اشتراک‌گذاری شده
            تا ۳۰ دقیقه دسترسی دارد.
          </p>
          <input
            dir="ltr"
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            style={{ width: "100%" }}
            value={location.origin + "/courier#" + key}
          />
          <button
            className="btn"
            onClick={() => {
              send(key, "stop").catch(() => {});
              reset();
            }}
          >
            پایان نشست
          </button>
          {point ? (
            <>
              <strong>
                آخرین موقعیت: {new Date(point.at).toLocaleTimeString("fa-IR")}
              </strong>
              <a
                target="_blank"
                rel="noreferrer"
                href={mapProvider([point.lat, point.lon]).route}
              >
                باز کردن موقعیت در نقشه
              </a>
            </>
          ) : (
            <p>در انتظار موقعیت تازه از پیک…</p>
          )}
        </>
      )}
      {note && <small>{note}</small>}
    </section>
  );
}
