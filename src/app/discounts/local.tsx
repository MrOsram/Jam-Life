"use client";
import { STORES, storeHref } from "@/lib/data";
import { useDemoCoins, unlocked } from "@/lib/demo-rewards";
import { fa } from "@/lib/format";
import { useJam } from "@/lib/state";
import Link from "next/link";
export default function Local() {
  const { orders } = useJam();
  const coins = useDemoCoins(orders);
  return (
    <section className="city-width compare">
      <h1>سکه‌های جم‌پلی · {fa(coins)} سکه</h1>
      <p>
        هر امتیاز رکورد چوب‌شکن ۱۰۰ سکه و هر کاپ از بالاترین رتبهٔ ثبت‌شده در
        جم‌پلی ۱۰ سکه دارد. سقف آزمایشی ۸۰ هزار سکه است. سکه‌ها فقط در همین
        مرورگر برای خرید نمایشی استفاده می‌شوند و ارزش مالی ندارند.
      </p>
      <article>
        <Link href="/play/chub-shekan">بازی چوب‌شکن</Link>
        <Link href="/play">ورود به جم‌پلی</Link>
      </article>
      <h2>تخفیف خرید بعدی</h2>
      <p>
        بعد از تحویل یک خرید بدون تخفیف به مبلغ حداقل ۲۰۰ هزار تومان، در خرید
        بعدی از همان فروشگاه می‌توانید تا ۱۰٪ بهای کالا را با سکه کم کنید. هر
        سکه یک تومان است. پس از استفاده به یک خرید کامل دیگر نیاز دارید.
      </p>
      {STORES.filter((s) => !s.service)
        .sort(
          (a, b) =>
            Number(unlocked(b.id, orders)) - Number(unlocked(a.id, orders)),
        )
        .map((s) => (
          <article key={s.id}>
            <b>{s.name}</b>
            <p>
              {unlocked(s.id, orders) ? "تخفیف باز است" : "نیاز به خرید کامل"}
            </p>
            <Link href={storeHref(s)}>خرید</Link>
          </article>
        ))}
    </section>
  );
}
