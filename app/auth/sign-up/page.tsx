import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create an account | BookLoop",
  description: "Join BookLoop to buy and sell second-hand school books.",
};

export default function SignUpPage() {
  return (
    <AuthCard mode="sign-up">
      <SignUpForm />
    </AuthCard>
  );
}
