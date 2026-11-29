import { eq, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { items } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { getStoredObject, isValidObjectKey } from "@/lib/object-store";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;

  if (!isValidObjectKey(key) || !isDatabaseConfigured()) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const db = getDb();
  const objectUrl = `/api/objects/${key}`;

  const [itemRow] = await db
    .select({ status: items.status })
    .from(items)
    .where(
      or(
        eq(items.imageData, objectUrl),
        sql`${objectUrl} = ANY(${items.galleryImages})`
      )
    );

  if (!itemRow) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const isPublicForSale = itemRow.status === "FOR_SALE";

  if (!isPublicForSale) {
    const session = await getAdminSession();
    if (!session) {
      return new NextResponse("Not Found", { status: 404 });
    }
  }

  const stored = await getStoredObject(key);
  if (!stored) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(stored.data), {
    status: 200,
    headers: {
      "Content-Type": stored.contentType,
      "Content-Length": String(stored.sizeBytes),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPublicForSale
        ? "public, max-age=3600, stale-while-revalidate=86400"
        : "private, no-store",
    },
  });
}
