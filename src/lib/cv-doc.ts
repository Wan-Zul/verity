// Server + client shared helper for the initial CV document HTML.
import { sampleCVVersion, sampleProfile } from "./sample-data";

export function initialCVHtml(): string {
  const cv = sampleCVVersion;
  const byId = new Map(sampleProfile.experience.map((i) => [i.id, i]));
  const bullets = cv.bullets
    .map((b) => {
      const src = b.sourceItemIds
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((i) => `${i!.title}, ${i!.org}`)
        .join("; ");
      return `<li>${b.text}<br /><span class="src">${src}</span></li>`;
    })
    .join("");
  return `<h1>${sampleProfile.name}</h1><h2>${cv.headline}</h2><p>${cv.summary}</p><ul>${bullets}</ul><h2>Skills</h2><p>${cv.skills.join(", ")}</p>`;
}
