import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

// AC5: PDF export. The AI never produces files — this route renders the
// VALIDATED structured JSON (from /api/tailor) as print-ready HTML with
// selectable text; "Save as PDF" in the print dialog produces the file.
// Navy headings + a thin gold rule; readable in black and white.

const Body = z.object({
  headline: z.string().default(""),
  summary: z.string().default(""),
  bullets: z.array(
    z.object({
      text: z.string(),
      sourceIds: z.array(z.string()).default([]),
      section: z.enum(["experience", "education"]),
    })
  ),
  skills: z.array(z.string()).default([]),
  jobRole: z.string().optional(),
  jobCompany: z.string().optional(),
});

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: z.infer<typeof Body>;
  try {
    const contentType = req.headers.get("content-type") ?? "";
    const raw =
      contentType.includes("application/json")
        ? await req.json()
        : JSON.parse((await req.formData()).get("payload") as string);
    body = Body.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid CV data." }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });

  const expBullets = body.bullets.filter((b) => b.section === "experience");
  const eduBullets = body.bullets.filter((b) => b.section === "education");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(user.name)} — CV${body.jobCompany ? ` for ${esc(body.jobCompany)}` : ""}</title>
<style>
  @page { size: A4; margin: 15mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Inter, Arial, sans-serif; color: #0F1F3D;
         margin: 0 auto; max-width: 75ch; padding: 1.5rem 1rem; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0; letter-spacing: -0.01em; }
  .sub { color: #64748B; margin: 3px 0 0; font-size: 13px; }
  .contact { color: #64748B; font-size: 12px; margin: 6px 0 0; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em;
       border-bottom: 1.5px solid #C9A24B; padding-bottom: 3px; margin: 18px 0 8px; }
  .summary { margin: 0; font-size: 13px; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 4px 0 4px 10px; border-left: 2px solid #0F1F3D; margin: 6px 0; font-size: 13px; }
  li .src { display: block; font-size: 10px; color: #64748B; margin-top: 1px; }
  .skills { margin: 0; font-size: 12.5px; }
  .noprint { position: fixed; top: 0; left: 0; right: 0; background: #F8F9FC;
    border-bottom: 1px solid #E5EAF1; padding: 10px 16px; font-size: 13px;
    font-family: sans-serif; z-index: 10; }
  .noprint a { color: #0F1F3D; }
  @media print { body { padding: 0; max-width: none; } .noprint { display: none !important; } }
</style>
</head>
<body>
<div class="noprint">This CV opens in print view. Choose "Save as PDF" to export it (text stays selectable).
<a href="/tracker">Back to Verity</a></div>
<h1>${esc(user.name)}</h1>
<p class="sub">${esc(body.headline)}</p>
<p class="contact">${[profile?.location, profile?.email ?? user.email, profile?.phone]
    .filter((x): x is string => Boolean(x))
    .map((x) => esc(x))
    .join(" · ")}</p>
<h2>Summary</h2>
<p class="summary">${esc(body.summary)}</p>
<h2>Experience</h2>
<ul>
${expBullets
  .map(
    (b) =>
      `<li>${esc(b.text)}<span class="src">Source: ${esc(b.sourceIds.join(", "))}</span></li>`
  )
  .join("\n")}
</ul>
<h2>Education</h2>
<ul>
${eduBullets.map((b) => `<li>${esc(b.text)}</li>`).join("\n")}
</ul>
<h2>Skills</h2>
<p class="skills">${esc(body.skills.join(", "))}</p>
<script>window.addEventListener("load", () => setTimeout(() => window.print(), 300));</script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
