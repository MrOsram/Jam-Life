"use client";
import { useState } from "react";
import { fa } from "@/lib/format";
type Row = { id: string; stars: number; body: string };
export default function Opinions({ id }: { id: string }) {
  const [rows, set] = useState<Row[]>([]),
    [text, edit] = useState(""),
    [stars, rate] = useState(5),
    [status, tell] = useState(""),
    [busy, wait] = useState(false);
  async function handle(post = false) {
    wait(true);
    tell("");
    try {
      const r = await fetch(
        "/api/opinions?shop=" + encodeURIComponent(id),
        post
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ shop: id, body: text, stars }),
            }
          : {},
      );
      if (!r.ok) throw Error();
      const result = await r.json();
      if (post) {
        edit("");
        set([result, ...rows]);
        tell("نظر شما ثبت شد.");
      } else set(result);
    } catch {
      tell("خطا در ارتباط؛ دوباره تلاش کنید.");
    } finally {
      wait(false);
    }
  }
  return (
    <details
      className="opinions"
      onToggle={(e) => {
        if (e.currentTarget.open) handle();
      }}
    >
      <summary>
        نظرهای کاربران{" "}
        {rows.length > 0 &&
          `· ★ ${fa((rows.reduce((n, r) => n + r.stars, 0) / rows.length).toFixed(1))}`}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handle(true);
        }}
      >
        <select
          aria-label="امتیاز"
          value={stars}
          onChange={(e) => rate(+e.target.value)}
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {fa(n)} ستاره
            </option>
          ))}
        </select>
        <input
          required
          maxLength={500}
          value={text}
          onChange={(e) => edit(e.target.value)}
          placeholder="نظر عمومی شما دربارهٔ این فروشگاه"
        />
        <button disabled={busy || !text.trim()}>ثبت نظر</button>
      </form>
      <small role="status">
        {busy
          ? "لطفاً صبر کنید…"
          : status ||
            (!rows.length
              ? "هنوز نظری در نسخه آزمایشی ثبت نشده است."
              : "نظرات عمومی‌اند و خرید تأیید نشده است.")}
      </small>
      {rows.map((r) => (
        <p key={r.id}>
          ★ {fa(r.stars)} · {r.body}
        </p>
      ))}
    </details>
  );
}
