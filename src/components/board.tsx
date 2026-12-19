import { tomanT } from "@/lib/format";
import type { Board } from "@/lib/board";
export default function Display({ board: b }: { board: Board }) {
  return (
    <section className={"menu-board board-" + b.theme}>
      <h2>{b.title || "نام کسب‌وکار"}</h2>
      {!b.items.length && <p>محصولات شما اینجا نمایش داده می‌شوند.</p>}
      {b.items.map((i, k) => (
        <div className="dish" key={k}>
          {i.image && <img loading="lazy" decoding="async" width="74" height="74" alt={i.name} src={i.image} />}
          <div>
            <b>{i.name}</b>
            <p>{i.description}</p>
            {i.image && (
              <small>
                عکس:{" "}
                {i.image.startsWith("https://") && i.source ? (
                  <a
                    style={{ textDecoration: "underline" }}
                    href={i.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    ویکی‌انبار · منبع و مجوز
                  </a>
                ) : i.image.startsWith("/") ? (
                  "آرشیو جم‌لایف (نمونه)"
                ) : (
                  "صاحب کسب‌وکار"
                )}
              </small>
            )}
          </div>
          <strong>{tomanT(i.price_toman)}</strong>
        </div>
      ))}
    </section>
  );
}
