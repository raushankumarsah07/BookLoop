import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign in | BookLoop",
  description: "Sign in to find and share affordable second-hand school books.",
};

export default function SignInPage() {
  return (
    <AuthCard mode="sign-in">
      <Suspense fallback={<p className="text-sm text-stone-600">Loading sign-in…</p>}>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}
