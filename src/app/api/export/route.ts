import { NextResponse } from "next/server";
import { sampleProfile, sampleCVVersion, sampleJobExtracted } from "@/lib/sample-data";

// Print-ready HTML: opens with the browser's print dialog; "Save as PDF"
// produces a selectable-text PDF (AC5 path in the full build).
export async function GET() {
  const cv = sampleCVVersion;
  const job = sampleJobExtracted;
  const byId = new Map(sampleProfile.experience.map((i) => [i.id, i]));

  const bullets = cv.bullets
    .map((b) => {
      const src = b.sourceItemIds
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((i) => `${i!.title}, ${i!.org}`)
        .join("; ");
      return `<li><span class="text">${b.text}</span><span class="src">${src}</span></li>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${sampleProfile.name} — CV for ${job.company}</title>
<style>
  @page { size: A4; margin: 16mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: "Plus Jakarta Sans", Arial, sans-serif; color: #134E4A;
         margin: 0 auto; max-width: 75ch; padding: 2rem 1.5rem; line-height: 1.55; }
  h1 { font-size: 22px; margin: 0; }
  .role { color: #475569; margin: 4px 0 0; font-size: 14px; }
  .contact { color: #475569; font-size: 13px; margin: 8px 0 0; }
  h2 { font-size: 15px; border-bottom: 1px solid #99F6E4; padding-bottom: 4px;
       margin: 20px 0 10px; }
  .summary { margin: 0; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 6px 0 6px 12px; border-left: 3px solid #0D9488; margin: 8px 0; }
  li .text { display: block; }
  li .src { display: block; font-size: 11px; color: #0F766E; margin-top: 2px; }
  .skills { margin: 0; }
  @media print {
    body { padding: 0; max-width: none; }
    .noprint { display: none !important; }
  }
  .noprint { position: fixed; top: 0; left: 0; right: 0; background: #F0FDFA;
    border-bottom: 1px solid #99F6E4; padding: 10px 16px; font-size: 14px;
    font-family: sans-serif; z-index: 10; }
  .noprint a { color: #0F766E; }
</style>
</head>
<body>
<div class="noprint">This CV opens in print view. Choose "Save as PDF" to export it.
<a href="/tailor">Back to Verity</a></div>
<h1>${sampleProfile.name}</h1>
<p class="role">${cv.headline}</p>
<p class="contact">${sampleProfile.email} · ${sampleProfile.phone} · ${sampleProfile.location}</p>
<h2>Summary</h2>
<p class="summary">${cv.summary}</p>
<h2>Experience</h2>
<ul>
${bullets}
</ul>
<h2>Skills</h2>
<p class="skills">${cv.skills.join(", ")}</p>
<script>window.addEventListener("load", () => setTimeout(() => window.print(), 300));</script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
