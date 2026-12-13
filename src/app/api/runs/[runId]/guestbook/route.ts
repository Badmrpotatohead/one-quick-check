import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { verificationRuns, verifiedHumans } from "@/db/schema";
import { cleanGuestbookName } from "@/lib/guestbook";

const uuidSchema = z.string().uuid();
const bodySchema = z.object({ name: z.string().max(200) });

/**
 * Lets a visitor who got through sign the guestbook with a name of their own.
 * One signature per verified run, and only once the run is unlocked, so the
 * gate itself is the rate limit.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  const idCheck = uuidSchema.safeParse(runId);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid runId UUID" }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const body = bodySchema.safeParse(rawBody);
  if (!body.success) {
    return NextResponse.json(
      { error: "Send a name to sign the guestbook with." },
      { status: 400 },
    );
  }

  const cleaned = cleanGuestbookName(body.data.name);
  if (!cleaned.ok) {
    return NextResponse.json({ error: cleaned.reason }, { status: 422 });
  }

  const db = getDb();
  const rows = await db
    .select({
      status: verificationRuns.status,
      isSynthetic: verificationRuns.isSynthetic,
      signedName: verifiedHumans.signedName,
      entryId: verifiedHumans.id,
    })
    .from(verificationRuns)
    .leftJoin(verifiedHumans, eq(verifiedHumans.runId, verificationRuns.id))
    .where(eq(verificationRuns.id, idCheck.data))
    .limit(1);

  const run = rows[0];
  if (!run) {
    return NextResponse.json(
      { error: "Verification run not found" },
      { status: 404 },
    );
  }
  if (run.status !== "unlocked" || run.entryId === null || run.isSynthetic) {
    return NextResponse.json(
      { error: "Only verified humans may sign the guestbook." },
      { status: 409 },
    );
  }
  if (run.signedName) {
    return NextResponse.json(
      {
        error: "This guestbook entry is already signed. Ink is permanent.",
        signedName: run.signedName,
      },
      { status: 409 },
    );
  }

  // The IS NULL guard makes two simultaneous submissions settle on one name.
  const updated = await db
    .update(verifiedHumans)
    .set({ signedName: cleaned.name })
    .where(
      and(
        eq(verifiedHumans.runId, idCheck.data),
        isNull(verifiedHumans.signedName),
      ),
    )
    .returning({ signedName: verifiedHumans.signedName });

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "This guestbook entry is already signed. Ink is permanent." },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true, signedName: cleaned.name });
}
