import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

/**
 * Lets the admin dashboard bust the public site's fetch cache right after a save, instead of
 * visitors seeing stale (or still-default) content for up to the fetch's own `revalidate` window.
 * Not exposed under `/api/:path*` on purpose — that prefix is rewritten to the backend, and a
 * filesystem route like this one is matched before that rewrite runs.
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-revalidate-secret");
  if (secret !== (process.env.REVALIDATE_SECRET || "dev-revalidate-secret")) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const tags: unknown = body?.tags;
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string")) {
    return NextResponse.json({ success: false, message: "tags must be a string[]" }, { status: 400 });
  }

  for (const tag of tags as string[]) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({ success: true, tags });
}
