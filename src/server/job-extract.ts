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

/** Drop anything the ad text doesn't support. Pure, so it is unit-tested. */
export function groundJob(job: ExtractedJob, adText: string): ExtractedJob {
  const source = tokenSet(adText);
  const stems = new Set(Array.from(source, stem));
  const keep = (v: string | null) => (v && grounded(v, source, stems) ? v : null);
  return {
    ...job,
    company: keep(job.company),
    role: keep(job.role),
    location: keep(job.location),
    requirements: job.requirements.filter((r) => grounded(r, source, stems)),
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
