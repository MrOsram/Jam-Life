import { randomUUID } from "node:crypto";
import { isDemoMode } from "@/lib/demo";
type Stream = {
  expires: number;
  point?: { lat: number; lon: number; at: number };
};
const streams = new Map<string, Stream>();
const fail = (status = 400) => new Response(null, { status });
export async function POST(req: Request) {
  if (!isDemoMode() || req.headers.get("content-type") !== "application/json")
    return fail(403);
  const { key, action, lat, lon } = await req.json();
  const now = Date.now();
  if (action === "new") {
    if (streams.size >= 1000) return fail(429);
    const token = randomUUID();
    streams.set(token, { expires: now + 1800000 });
    setTimeout(() => streams.delete(token), 1800000).unref();
    return Response.json({ key: token });
  }
  const stream = streams.get(key);
  if (!stream || stream.expires <= now) return fail(410);
  if (action === "stop") {
    streams.delete(key);
    return Response.json({});
  }
  if (action === "update") {
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    )
      return fail();
    const point = { lat, lon, at: now };
    stream.point = point;
    setTimeout(() => {
      if (stream.point === point) delete stream.point;
    }, 60000).unref();
  }
  return Response.json(stream.point || null, {
    headers: { "Cache-Control": "no-store" },
  });
}
