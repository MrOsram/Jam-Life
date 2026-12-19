"use client";
import { useState } from "react";
type Photo = {
  thumburl: string;
  descriptionurl: string;
  extmetadata?: { LicenseShortName?: { value: string } };
};
export default function Commons({
  name,
  choose,
}: {
  name: string;
  choose: (url: string, source: string) => void;
}) {
  const [photos, set] = useState<Photo[]>([]),
    [status, tell] = useState("");
  async function search() {
    tell("در حال جست‌وجو…");
    set([]);
    try {
      const q = new URLSearchParams({
        origin: "*",
        action: "query",
        format: "json",
        formatversion: "2",
        generator: "search",
        gsrsearch: `${name} filetype:bitmap`,
        gsrnamespace: "6",
        gsrlimit: "18",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiextmetadatafilter: "LicenseShortName",
        iiurlwidth: "500",
      });
      const r = await fetch("https://commons.wikimedia.org/w/api.php?" + q, {
        signal: AbortSignal.timeout(10000),
      });
      const rows = (await r.json()).query?.pages || [];
      const choices: Photo[] = rows
        .flatMap((p: { imageinfo?: Photo[] }) => p.imageinfo || [])
        .filter(
          (p: Photo) =>
            p.thumburl?.startsWith("https://upload.wikimedia.org/") &&
            ["CC0", "Public domain"].includes(
              p.extmetadata?.LicenseShortName?.value || "",
            ),
        )
        .slice(0, 6);
      set(choices);
      tell(
        choices.length
          ? "برای انتخاب روی عکس بزنید."
          : "عکس با مجوز عمومی پیدا نشد؛ عکس خودتان را انتخاب کنید.",
      );
    } catch {
      tell("اتصال به ویکی‌انبار برقرار نشد.");
    }
  }
  return (
    <div>
      <button disabled={!name.trim()} onClick={search}>
        جست‌وجوی عکس در ویکی‌انبار
      </button>
      <p role="status">{status}</p>
      <div className="cp-controls">
        {photos.map((p) => (
          <button
            key={p.thumburl}
            onClick={() => {
              choose(p.thumburl, p.descriptionurl);
              set([]);
              tell("عکس انتخاب شد.");
            }}
          >
            <img loading="lazy" decoding="async" width={88} alt={name} src={p.thumburl} />
          </button>
        ))}
      </div>
    </div>
  );
}
