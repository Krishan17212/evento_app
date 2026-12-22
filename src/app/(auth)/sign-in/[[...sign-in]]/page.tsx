import { Suspense } from "react";
import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import AuthLayout from "@/components/auth/AuthLayout";
import { clerkAppearance } from "@/components/auth/clerkAppearance";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-[480px] w-full max-w-[420px] animate-pulse rounded-[22px] bg-secondary" />}>
        <SignIn appearance={clerkAppearance} />
      </Suspense>
    </AuthLayout>
  );
}
