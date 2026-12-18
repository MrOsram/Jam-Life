import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { boards } from "@/db/schema";
import { library, type Board } from "@/lib/board";
import { isDemoMode } from "@/lib/demo";
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const fields = { id: boards.id, data: boards.data, expires: boards.expires };
export async function GET() {
  const token = (await cookies()).get("jamStudio")?.value;
  const rows = token
    ? await db
        .select(fields)
        .from(boards)
        .where(eq(boards.owner, hash(token)))
    : [];
  return Response.json(rows[0] ?? null, {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(req: Request) {
  if (!isDemoMode() || req.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 403 });
  const raw = await req.text();
  if (raw.length > 3500000) return new Response(null, { status: 413 });
  let b: Board;
  try {
    b = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    !b ||
    typeof b.title !== "string" ||
    !b.title.trim() ||
    b.title.length > 90 ||
    ![0, 1, 2].includes(b.theme) ||
    !Array.isArray(b.items) ||
    !b.items.length ||
    b.items.length > 80 ||
    b.items.some(
      (i) =>
        !i ||
        typeof i.name !== "string" ||
        !i.name.trim() ||
        i.name.length > 160 ||
        !Number.isSafeInteger(i.price_toman) ||
        i.price_toman < 1 ||
        i.price_toman > 9999999999 ||
        typeof i.description !== "string" ||
        i.description.length > 350 ||
        typeof i.image !== "string" ||
        (i.image &&
          !(
            i.image.startsWith(
              "https://upload.wikimedia.org/wikipedia/commons/",
            ) &&
            typeof i.source === "string" &&
            i.source.startsWith("https://commons.wikimedia.org/wiki/File:")
          ) &&
          !Object.values(library).some((f) => `/media/${f}.webp` === i.image) &&
          !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(i.image)),
    )
  )
    return new Response(null, { status: 400 });
  b = {
    title: b.title.trim(),
    theme: b.theme,
    items: b.items.map(({ name, description, price_toman, image, source }) => ({
      name: name.trim(),
      description,
      price_toman,
      image,
      ...(image.startsWith("https://") ? { source } : {}),
    })),
  };
  const jar = await cookies(),
    token = jar.get("jamStudio")?.value || randomUUID();
  const [row] = await db
    .insert(boards)
    .values({
      owner: hash(token),
      data: b,
      expires: new Date(Date.now() + 30 * 86400000),
    })
    .onConflictDoUpdate({ target: boards.owner, set: { data: b } })
    .returning(fields);
  jar.set("jamStudio", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 31536000,
  });
  return Response.json(row);
}
