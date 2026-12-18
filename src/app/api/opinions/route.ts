import { db } from "@/db";
import { comments } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { STORES } from "@/lib/data";
import { isDemoMode } from "@/lib/demo";
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("shop") || "";
  return Response.json(
    await db
      .select()
      .from(comments)
      .where(eq(comments.shop, id))
      .orderBy(desc(comments.created))
      .limit(30),
  );
}
export async function POST(req: Request) {
  if (!isDemoMode() || req.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 403 });
  const { shop, body, stars } = await req.json();
  if (
    !STORES.some((s) => s.id === shop) ||
    typeof body !== "string" ||
    !body.trim() ||
    body.length > 500 ||
    ![1, 2, 3, 4, 5].includes(stars)
  )
    return new Response(null, { status: 400 });
  const [row] = await db
    .insert(comments)
    .values({ shop, body: body.trim(), stars })
    .returning();
  return Response.json(row);
}
