import { Suspense } from "react";
import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import AuthLayout from "@/components/auth/AuthLayout";
import { clerkAppearance } from "@/components/auth/clerkAppearance";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-[480px] w-full max-w-[420px] animate-pulse rounded-[22px] bg-secondary" />}>
        <SignUp appearance={clerkAppearance} />
      </Suspense>
    </AuthLayout>
  );
}
