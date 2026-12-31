import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNext } from "@/lib/safe-next";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };
export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { next: requested, email } = await searchParams;
  const next = safeNext(requested);
  if (await getSession()) redirect(next);
  return (
    <SignInForm
      next={next}
      email={typeof email === "string" ? email : undefined}
    />
  );
}
