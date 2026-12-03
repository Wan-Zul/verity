// The one way to turn job ad text into structured fields. The model output is
// checked against the ad itself: a requirement (or company/role/location) is
// kept only if every word and number in it appears in the ad, so a small model
// can't invent a requirement that then shows up as a "gap" on the resume.
import { runAI, AIResult } from "./ai/client";
import { loadPrompt } from "./prompts";
import { ExtractedJob, ExtractedJobSchema } from "./schemas";
import { claimWords, numbersIn, tokenSet } from "./claims";

const stem = (w: string) => w.replace(/s$/, "");

/** True when every content word and number of `claim` appears in `source`. */
function grounded(claim: string, source: Set<string>, stems: Set<string>): boolean {
  return (
    claimWords(claim).every((w) => source.has(w) || stems.has(stem(w))) &&
    numbersIn(claim).every((n) => source.has(n))
  );
}

/** A checker: true when every content word and number of a claim is in `sourceText`. */
export function groundedIn(sourceText: string): (claim: string) => boolean {
  const source = tokenSet(sourceText);
  const stems = new Set(Array.from(source, stem));
  return (claim) => grounded(claim, source, stems);
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Drop anything the ad text doesn't support. Pure, so it is unit-tested. */
export function groundJob(job: ExtractedJob, adText: string): ExtractedJob {
  const ok = groundedIn(adText);
  const keep = (v: string | null | undefined) => (v && ok(v) ? v : null);
  const email = job.companyEmail?.trim().toLowerCase() ?? "";
  const phone = digits(job.companyPhone ?? "");
  return {
    ...job,
    company: keep(job.company),
    role: keep(job.role),
    location: keep(job.location),
    // contact details must be printed in the ad, character for character
    // a small model often misses the address, so fall back to the first one printed in the ad
    companyEmail:
      email && adText.toLowerCase().includes(email)
        ? email
        : adText.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0].toLowerCase() ?? null,
    companyPhone: phone.length >= 7 && digits(adText).includes(phone) ? job.companyPhone!.trim() : null,
    companyAddress: keep(job.companyAddress),
    requirements: job.requirements.filter(ok),
  };
}

export async function extractJob(
  userId: string,
  adText: string,
  maxChars = 8000
): Promise<AIResult<ExtractedJob>> {
  const text = adText.slice(0, maxChars);
  const result = await runAI({
    userId,
    feature: "extract-job-ad",
    system: loadPrompt("extract-job-ad"),
    user: `Job ad:\n"""\n${text}\n"""`,
    schema: ExtractedJobSchema,
  });
  return { ...result, data: groundJob(result.data, text) };
}
