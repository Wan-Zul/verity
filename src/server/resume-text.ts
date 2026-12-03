// Text out of an uploaded resume. Type comes from the file's bytes, not its name.
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx";

export function sniffResume(buf: Uint8Array): ResumeKind | null {
  const ascii = (i: number, s: string) => s.split("").every((c, j) => buf[i + j] === c.charCodeAt(0));
  if (buf.length > 4 && ascii(0, "%PDF")) return "pdf";
  // DOCX is a zip ("PK\x03\x04") holding word/document.xml
  if (buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 3 && buf[3] === 4) {
    const head = Buffer.from(buf.subarray(0, Math.min(buf.length, 200_000))).toString("latin1");
    if (head.includes("word/")) return "docx";
  }
  return null;
}

export async function extractResumeText(buf: Uint8Array, kind: ResumeKind): Promise<string> {
  if (kind === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
  return value;
}
