// Shared client/server user shape (kept out of server-only modules).
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  /** false until onboarding is finished; the app sends them to /onboarding */
  onboarded?: boolean;
}

/** Where a signed-in user lands. */
export const homeFor = (u: Pick<SessionUser, "onboarded">) => (u.onboarded ? "/dashboard" : "/onboarding");
