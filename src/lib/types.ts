export type ExperienceType = "work" | "project" | "society" | "education" | "volunteer" | "gap_answer";

export interface ExperienceItem {
  id: number;
  type: ExperienceType;
  title: string;
  org: string;
  start: string;
  end: string;
  description: string;
  bullets: string[];
  skills: string[];
}

export interface Profile {
  name: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  experience: ExperienceItem[];
}

export type GapStatus = "matched" | "missing" | "rephrased";

export interface GapItem {
  requirement: string;
  status: GapStatus;
  /** experience item ids that support this requirement, when matched/rephrased */
  sourceItemIds: number[];
}

export interface CVBullet {
  id: string;
  text: string;
  sourceItemIds: number[];
  section: "summary" | "experience" | "skills" | "education";
  flagged?: boolean;
}

export interface CVVersion {
  id: string;
  jobCompany: string;
  jobRole: string;
  headline: string;
  summary: string;
  bullets: CVBullet[];
  skills: string[];
  createdAt: string;
}

export type ApplicationStatus =
  | "Saved"
  | "Applied"
  | "Assessment"
  | "Interview"
  | "Offer"
  | "Rejected";

export interface Application {
  id: number;
  company: string;
  role: string;
  status: ApplicationStatus;
  deadline: string | null;
  appliedAt: string | null;
  followUpAt: string | null;
  cvVersionId: string | null;
  notes: string;
}
