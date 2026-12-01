// Client-side store: localStorage-backed session, applications, draft CV, profile.
// Replaced by the DB in the full build; the accessors keep call sites stable.

import { Application, ApplicationStatus, Profile } from "./types";
import { sampleApplications, sampleProfile } from "./sample-data";

const SESSION_KEY = "verity-session";
const APPS_KEY = "verity-applications";
const DRAFT_CV_KEY = "verity-draft-cv";
const PROFILE_KEY = "verity-profile";

export interface Session {
  name: string;
  email: string;
}

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable — degrade silently */
  }
}

export function getSession(): Session | null {
  return read<Session>(SESSION_KEY);
}

export function setSession(s: Session) {
  write(SESSION_KEY, s);
}

export function clearSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
}

export function getApplications(): Application[] {
  const stored = read<Application[]>(APPS_KEY);
  return stored ?? sampleApplications;
}

export function saveApplications(apps: Application[]) {
  write(APPS_KEY, apps);
}

export function addApplication(app: Omit<Application, "id">): Application {
  const apps = getApplications();
  const id = Math.max(0, ...apps.map((a) => a.id)) + 1;
  const next: Application = { ...app, id };
  saveApplications([...apps, next]);
  return next;
}

export function getDraftCV(): string | null {
  return read<string>(DRAFT_CV_KEY);
}

export function saveDraftCV(html: string) {
  write(DRAFT_CV_KEY, html);
}

export function getProfile(): Profile {
  return read<Profile>(PROFILE_KEY) ?? sampleProfile;
}

export function saveProfile(p: Profile) {
  write(PROFILE_KEY, p);
}

export const STATUS_OPTIONS: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];
