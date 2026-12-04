import { AuthFrame } from "@/components/layout/AuthFrame";
import { AuthCard } from "@/components/auth/AuthCard";

export const metadata = { title: "Sign up for Verity" };

export default function SignupPage() {
  return (
    <AuthFrame>
      <AuthCard initial="signup" />
    </AuthFrame>
  );
}
