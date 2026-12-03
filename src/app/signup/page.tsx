import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthFormSkeleton, AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Create account · SaltWise" };

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Your prescriptions are reviewed by a registered pharmacist and kept private to you."
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <AuthForm mode="signup" />
      </Suspense>
    </AuthShell>
  );
}
