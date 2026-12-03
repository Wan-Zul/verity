// Versioned prompt loader. Code references a prompt by name; this file
// resolves the latest version on disk. Bump by adding <name>.v<n+1>.md.
import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const PROMPTS_DIR = join(process.cwd(), "prompts");
const cache = new Map<string, string>();

export function loadPrompt(name: string): string {
  const cached = cache.get(name);
  if (cached) return cached;
  const files = readdirSync(PROMPTS_DIR).filter((f) => f.startsWith(`${name}.v`) && f.endsWith(".md"));
  if (files.length === 0) throw new Error(`No prompt file found for "${name}" in /prompts`);
  // numeric: v10 is newer than v2
  files.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const latest = files[files.length - 1];
  const content = readFileSync(join(PROMPTS_DIR, latest), "utf-8");
  cache.set(name, content);
  return content;
}
