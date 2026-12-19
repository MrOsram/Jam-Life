"use client";
import { useState, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { parseMenu } from "@/lib/menu-import";
import { themes, suggest, type Board, type Dish } from "@/lib/board";
import Display from "@/components/board";
import { PLANS } from "@/lib/data";
import { isDemoMode } from "@/lib/demo";
import { enD, fa } from "@/lib/format";
import Commons from "@/components/commons";
import Link from "next/link";
export default function Studio() {
  const [board, set] = useState<Board>({ title: "", theme: 2, items: [] }),
    [text, type] = useState(""),
    [auto, pick] = useState(true),
    [message, tell] = useState(""),
    [url, link] = useState(""),
    [busy, wait] = useState(true);
  const [ready, loaded] = useState(false);
  const [dirty, mark] = useState(false);
  const draftKey = "jam.studio.draft.v1";
  useEffect(() => {
    let active = true;
    fetch("/api/studio")
      .then((r) => r.json())
      .then((r) => {
        if (!active) return;
        if (r) {
          set(r.data);
          link(location.origin + "/board/" + r.id);
        }
        try {
          const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
          if (
            draft &&
            draft.owner === (r?.id || "") &&
            Array.isArray(draft.board?.items)
          ) {
            set(draft.board);
            type(draft.text);
            mark(true);
            tell("پیش‌نویس این تب بازیابی شد. تغییرات هنوز منتشر نشده‌اند.");
          }
        } catch {
          /* Storage may be disabled. */
        }
      })
      .catch(() => {
        if (active)
          tell(
            "خواندن منو انجام نشد. پیش از ویرایش، صفحه را دوباره بارگذاری کنید.",
          );
      })
      .finally(() => {
        if (active) {
          wait(false);
          loaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || !dirty) return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({ owner: url.split("/").pop() || "", board, text }),
      );
    } catch {
      tell(
        "فضای ذخیره پیش‌نویس کافی نیست. پیش از بستن صفحه، تغییرات را منتشر کنید.",
      );
    }
  }, [ready, dirty, board, text, url]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const [ai, enable] = useState(false);
  const [menuPhoto, setMenuPhoto] = useState("");
  useEffect(() => {
    fetch("/api/menu-assistant")
      .then((r) => r.json())
      .then((r) => enable(r.enabled))
      .catch(() => {});
  }, []);
  async function extract() {
    wait(true);
    try {
      const r = await fetch("/api/menu-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          title: board.title,
          image: menuPhoto || undefined,
        }),
      });
      const list: Dish[] = await r.json();
      if (!list.length) throw Error();
      type("");
      setMenuPhoto("");
      set((b) => ({
        ...b,
        items: [
          ...b.items,
          ...list.map((i) => ({ ...i, image: auto ? suggest(i.name) : "" })),
        ],
      }));
      tell(
        "پیش‌نویس هوشمند اضافه شد؛ نام و قیمت‌ها را با متن اصلی تطبیق دهید.",
      );
    } catch {
      tell("استخراج هوشمند انجام نشد؛ از افزودن عادی استفاده کنید.");
    } finally {
      wait(false);
    }
  }
  function add() {
    const items: Dish[] = [],
      rest: string[] = [];
    for (const line of text.trim().split(/\n/)) {
      const [cost, ...details] = line.split(/\s+[-–|]\s+/);
      const parsed = parseMenu(
        cost.trim().replace(/(\d|[۰-۹]|هزار)$/, "$1 تومان"),
      );
      if (parsed.unresolved.length) rest.push(line);
      for (const d of parsed.drafts)
        items.push({
          ...d,
          description: details.join(" ") || d.description,
          image: auto ? suggest(d.name) : "",
        });
    }
    set({ ...board, items: [...board.items, ...items] });
    type(rest.join("\n"));
    mark(true);
    tell(
      rest.length
        ? "قیمت سطرهای باقی‌مانده را بررسی کنید."
        : `${fa(items.length)} محصول اضافه شد. پیش از انتشار جزئیات و تصاویر را بررسی کنید.`,
    );
  }
  function update(k: number, patch: Partial<Dish>) {
    mark(true);
    set((b) => ({
      ...b,
      items: b.items.map((i, n) => (k === n ? { ...i, ...patch } : i)),
    }));
  }
  async function upload(k: number, f?: File) {
    if (!f) return;
    try {
      if (f.size > 8000000) throw Error();
      const img = await createImageBitmap(f);
      const c = document.createElement("canvas");
      const ratio = Math.min(1, 600 / Math.max(img.width, img.height));
      c.width = img.width * ratio;
      c.height = img.height * ratio;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      update(k, { image: c.toDataURL("image/jpeg", 0.8), source: undefined });
    } catch {
      tell("عکس معتبر کمتر از ۸ مگابایت انتخاب کنید.");
    }
  }
  async function publish() {
    if (text.trim()) return tell("متن واردشده را به منو اضافه یا پاک کنید.");
    if (!board.title.trim() || !board.items.length)
      return tell("نام کسب‌وکار و حداقل یک محصول لازم است.");
    wait(true);
    try {
      const r = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(board),
      });
      if (!r.ok) {
        tell(
          r.status === 413
            ? "حجم کل تصاویر زیاد است."
            : "نام کسب‌وکار، قیمت‌ها و تعداد محصولات (۱ تا ۸۰) را بررسی کنید.",
        );
        return;
      }
      const data = await r.json();
      link(location.origin + "/board/" + data.id);
      mark(false);
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
      tell(
        "تاریخ پایان انتشار آزمایشی: " +
          new Date(data.expires).toLocaleDateString("fa-IR"),
      );
    } catch {
      tell("ارتباط برقرار نشد؛ دوباره تلاش کنید.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="city-width compare studio">
      <h1>استودیوی منوی دیجیتال</h1>
      <p>
        منوی خود را بسازید و کد QR آن را روی میز بگذارید. برای ویرایش، به همین
        مرورگر برگردید.
      </p>
      <div className="studio-grid">
        <section
          className="editor"
          inert={!ready || busy}
          aria-busy={busy}
          onChangeCapture={() => mark(true)}
        >
          {dirty && <small>پیش‌نویس این تب · منتشر نشده</small>}
          <label>
            نام کسب‌وکار
            <input
              placeholder="مثلاً کافه نخل"
              maxLength={90}
              value={board.title}
              onChange={(e) => set({ ...board, title: e.target.value })}
            />
          </label>
          <div className="cp-controls">
            {themes.map((n, k) => (
              <button
                key={n}
                aria-pressed={board.theme === k}
                onClick={() => {
                  mark(true);
                  set({ ...board, theme: k });
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <b>دستیار ورود محصولات</b>
          <p>
            در هر سطر نام و قیمت به تومان را بنویسید. توضیح را با « - » جدا
            کنید.
          </p>
          <textarea
            aria-label="فهرست محصولات و قیمت‌ها"
            rows={4}
            maxLength={4000}
            value={text}
            onChange={(e) => type(e.target.value)}
            placeholder={"لاته ۹۵ هزار تومان - با شیر تازه\nکیک شکلاتی ۱۲۰۰۰۰"}
          />
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={() => pick(!auto)}
            />{" "}
            پیشنهاد عکس از آرشیو جم‌لایف
          </label>
          <button disabled={!text.trim()} onClick={add}>
            افزودن به منو
          </button>
          {ai && (
            <>
              <label>
                عکس منو (اختیاری، حداکثر ۴ مگابایت)
                <input
                  aria-label="عکس منو برای استخراج"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!/^(image\/(png|jpeg|webp))$/.test(file.type)) {
                      setMenuPhoto("");
                      tell("فقط فایل‌های PNG، JPEG یا WebP پذیرفته می‌شوند.");
                      e.target.value = "";
                      return;
                    }
                    if (file.size > 4 * 1024 * 1024) {
                      setMenuPhoto("");
                      tell("حجم عکس باید کمتر از ۴ مگابایت باشد.");
                      e.target.value = "";
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () =>
                      setMenuPhoto(
                        typeof reader.result === "string" ? reader.result : "",
                      );
                    reader.onerror = () => {
                      setMenuPhoto("");
                      tell("خواندن عکس انجام نشد؛ دوباره انتخاب کنید.");
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {menuPhoto && (
                <button type="button" onClick={() => setMenuPhoto("")}>
                  حذف عکس انتخاب‌شده
                </button>
              )}
              <small>
                با انتخاب استخراج، متن و عکس برای پردازش به OpenAI فرستاده
                می‌شود.
              </small>
              <button
                disabled={(!text.trim() && !menuPhoto) || busy}
                onClick={extract}
              >
                استخراج پیش‌نویس از متن یا عکس منو
              </button>
            </>
          )}
          {board.items.length > 0 && (
            <a className="preview-link" href="#preview">
              پیش‌نمایش منو · {fa(board.items.length)} محصول
            </a>
          )}
          {board.items.map((d, k) => (
            <fieldset key={k}>
              <input
                aria-label="نام کالا"
                value={d.name}
                onChange={(e) => update(k, { name: e.target.value })}
              />
              <input
                aria-label="قیمت به تومان"
                inputMode="numeric"
                value={d.price_toman || ""}
                onChange={(e) =>
                  update(k, {
                    price_toman: Number(enD(e.target.value).replace(/\D/g, "")),
                  })
                }
              />
              <input
                aria-label="توضیح"
                placeholder="توضیحات"
                maxLength={350}
                value={d.description}
                onChange={(e) => update(k, { description: e.target.value })}
              />
              <input
                aria-label="عکس محصول"
                type="file"
                accept="image/*"
                onChange={(e) => upload(k, e.target.files?.[0])}
              />
              <Commons
                name={d.name}
                choose={(image, source) => update(k, { image, source })}
              />
              <div className="cp-controls">
                {d.image && (
                  <button
                    onClick={() => update(k, { image: "", source: undefined })}
                  >
                    حذف عکس
                  </button>
                )}
                <button
                  onClick={() => {
                    mark(true);
                    set({
                      ...board,
                      items: board.items.filter((_, n) => k !== n),
                    });
                  }}
                >
                  حذف محصول
                </button>
              </div>
            </fieldset>
          ))}
          {isDemoMode() ? (
            <button className="publish" disabled={busy} onClick={publish}>
              {url ? "ذخیرهٔ تغییرات" : "انتشار آزمایشی ۳۰ روزه و ساخت QR"}
            </button>
          ) : (
            <Link href="/panel">ورود به پنل فروشنده</Link>
          )}
          <p role="status">{message}</p>
        </section>
        <div id="preview">
          <Display board={board} />
          {url && (
            <article>
              <QRCodeCanvas
                value={url}
                id="menu-qr"
                size={200}
                marginSize={4}
              />
              <a href={url} target="_blank" rel="noreferrer">
                منوی منتشرشده
              </a>
              <button
                onClick={() => {
                  const a = document.createElement("a");
                  a.download = "jam-qr.png";
                  a.href = (
                    document.getElementById("menu-qr") as HTMLCanvasElement
                  ).toDataURL();
                  a.click();
                }}
              >
                دانلود QR
              </button>
            </article>
          )}
        </div>
      </div>
      <h2>اشتراک‌های ماهانه</h2>
      {PLANS.map((p) => (
        <article key={p.id}>
          <div>
            <b>{p.name}</b>
            <p>{p.desc}</p>
          </div>
          {fa(p.price)} تومان<Link href="/subscriptions">جزئیات اشتراک</Link>
        </article>
      ))}
    </section>
  );
}
