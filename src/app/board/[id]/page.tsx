import { db } from "@/db";
import { boards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Display from "@/components/board";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const [row] = await db.select().from(boards).where(eq(boards.id, id));
  if (!row) notFound();
  if (row.expires < new Date())
    return (
      <p className="compare city-width">
        دورهٔ آزمایشی این منو پایان یافته است.
      </p>
    );
  return (
    <div className="city-width compare">
      <Display board={row.data} />
    </div>
  );
}
