# فایل نهایی جم‌لایف

مبنای تحویل: MrOsram/Jam-Life در 3cdbee4432bf5af0a04ad8cf597ee71326c773ac

- سورس فعال همان برنامهٔ ریشه است، نه frontend قدیمی. مسیرهای اصلاح‌شده: /search و /orders و /profile. نسخهٔ قبلی فایل‌های ویرایش‌شده در original-root/before-customer قرار دارد. تمام فایل‌های ردیابی‌شده از جمله آرشیوهای قدیمی، تصاویر، فونت‌ها و فایل‌های باینری حفظ شده‌اند.
- برای دیدن نسخهٔ جدید بدون نصب وابستگی، در ریشهٔ بسته `python3 -m http.server 8080 --directory static-updated` را اجرا و `http://localhost:8080/Jam-Life/` را باز کنید. برای نمایش اصلی به‌جای static-updated از static-original استفاده کنید. در ویندوز می‌توانید به‌جای python3 از py استفاده کنید. هر دو خروجی از اسکریپت Pages مخزن ساخته شده‌اند و نباید مستقیماً با file:// باز شوند. اگر بین دو نسخه جابه‌جا می‌شوید صفحه را با بازخوانی کامل باز کنید.
- برای ساخت دوبارهٔ خروجی به‌روز، در ریشه پس از نصب وابستگی‌ها `python3 scripts/pages-build.py`، سپس `npm run build --prefix .pages` و `python3 scripts/pages-verify.py` را اجرا کنید. خروجی .pages/out را زیر /Jam-Life/ قرار دهید.
- برای اجرای کامل: Node.js 22، PostgreSQL و متغیر DATABASE_URL در .env محلی نیاز است. دستورها: `npm ci`، `npx drizzle-kit push --config=drizzle.config.ts`، `npm run build` و `npm start`. راهنمای اتصال Django و متغیرهای لازم در RUN-FA.md و .env.example است. فایل‌های خصوصی محیط اجرا، کش و node_modules بخشی از مخزن نیستند. وابستگی‌های دقیق با lockfile نصب می‌شوند.
- در حالت دمو سفارش‌ها و علاقه‌مندی‌ها در مرورگر نگهداری می‌شوند. اتصال به سرویس عملیاتی یا پرداخت واقعی در نسخهٔ ایستا وجود ندارد.
