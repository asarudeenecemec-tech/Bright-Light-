import { getFileBucket, isSafeImageKey } from "@/lib/storage";

type Ctx = { params: Promise<{ key: string[] }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { key: parts } = await ctx.params;
  const key = (parts || []).join("/");
  if (!isSafeImageKey(key)) return new Response("Not found", { status: 404 });

  const bucket = getFileBucket();
  if (!bucket) return new Response("Photo storage is not ready.", { status: 503 });

  try {
    const object = await bucket.get(key);
    if (!object) return new Response("Not found", { status: 404 });
    const headers = new Headers();
    headers.set("Content-Type", object.httpMetadata?.contentType || "application/octet-stream");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(object.body as unknown as BodyInit, { status: 200, headers });
  } catch (err) {
    console.error("read image failed", err);
    return new Response("Could not load the photo.", { status: 500 });
  }
}
