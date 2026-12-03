import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthFormSkeleton, AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Sign in · SaltWise" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to upload prescriptions, check out and see your orders.">
      <Suspense fallback={<AuthFormSkeleton />}>
        <AuthForm mode="login" />
      </Suspense>
    </AuthShell>
  );
}
