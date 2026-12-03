import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { MAX_PHOTO_BYTES, sniffImage } from "@/server/image";

export const dynamic = "force-dynamic";

// GET /api/profile/photo — the signed-in user's own photo
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const p = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { photo: true, photoMime: true },
  });
  if (!p?.photo || !p.photoMime) return NextResponse.json({ error: "No photo yet." }, { status: 404 });
  return new NextResponse(new Uint8Array(p.photo), {
    headers: {
      "Content-Type": p.photoMime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// PUT /api/profile/photo — multipart "file", JPEG or PNG up to 2 MB
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_PHOTO_BYTES + 64_000) {
    return NextResponse.json({ error: "Photo must be 2 MB or smaller." }, { status: 413 });
  }
  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch {
    /* handled below */
  }
  if (!file) return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) {
    return NextResponse.json({ error: "Photo must be 2 MB or smaller." }, { status: 413 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return NextResponse.json({ error: "Use a JPG or PNG photo." }, { status: 415 });

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, photo: Buffer.from(bytes), photoMime: mime },
    update: { photo: Buffer.from(bytes), photoMime: mime },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  await prisma.profile.updateMany({ where: { userId: user.id }, data: { photo: null, photoMime: null } });
  return NextResponse.json({ ok: true });
}
