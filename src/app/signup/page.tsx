"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setSession } from "@/lib/store";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter your name — it goes on your CV.");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Passwords are at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match. Check and try again.");
      return;
    }
    setError(null);
    setLoading(true);
    setTimeout(() => {
      setSession({ name: name.trim(), email });
      router.push("/tracker");
    }, 400);
  }

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 md:py-20">
      <div className="card-surface shadow-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
        <p className="mt-2 text-muted-foreground">
          Tell your story once. Verity tailors it to every job, honestly.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className="block font-semibold text-foreground mb-2">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className="field-input"
              placeholder="e.g. Nurul Iman binti Ahmad…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="email" className="block font-semibold text-foreground mb-2">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              className="field-input"
              placeholder="you@example.com…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="block font-semibold text-foreground mb-2">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              className="field-input"
              placeholder="At least 6 characters…"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="confirm" className="block font-semibold text-foreground mb-2">
              Confirm password
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              className="field-input"
              placeholder="Same password again…"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-[#C2410C] font-semibold">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-[#0F766E] font-semibold underline underline-offset-2">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
