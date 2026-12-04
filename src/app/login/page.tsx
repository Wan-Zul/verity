import { AuthFrame } from "@/components/layout/AuthFrame";
import { AuthCard } from "@/components/auth/AuthCard";

export const metadata = { title: "Log in to Verity" };

export default function LoginPage() {
  return (
    <AuthFrame>
      <AuthCard initial="login" />
    </AuthFrame>
  );
}
