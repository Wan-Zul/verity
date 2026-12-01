// Shared client/server user shape (kept out of server-only modules).
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
}
