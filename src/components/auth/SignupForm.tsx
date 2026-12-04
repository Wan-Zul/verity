"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function SignupForm({ onSwitch }: { onSwitch: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter your name — it goes on your resume.");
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
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      router.push("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  const field = (id: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold text-foreground">
        {label}
      </label>
      <input id={id} className="field-input" required {...props} />
    </div>
  );

  return (
    <>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        {field("signup-name", "Full name", {
          name: "name",
          type: "text",
          autoComplete: "name",
          placeholder: "e.g. Nurul Iman binti Ahmad",
          value: name,
          onChange: (e) => setName(e.target.value),
        })}
        {field("signup-email", "Email", {
          name: "email",
          type: "email",
          autoComplete: "email",
          spellCheck: false,
          placeholder: "you@example.com",
          value: email,
          onChange: (e) => setEmail(e.target.value),
        })}
        {field("signup-password", "Password", {
          name: "password",
          type: "password",
          autoComplete: "new-password",
          placeholder: "At least 6 characters",
          value: password,
          onChange: (e) => setPassword(e.target.value),
        })}
        {field("signup-confirm", "Confirm password", {
          name: "confirm",
          type: "password",
          autoComplete: "new-password",
          value: confirm,
          onChange: (e) => setConfirm(e.target.value),
        })}

        {error && (
          <p role="alert" className="text-sm font-semibold text-warning">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create my profile"}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <button type="button" onClick={onSwitch} className="focus-ring rounded font-semibold text-primary underline underline-offset-2">
          Log in
        </button>
      </p>
    </>
  );
}
