import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { localInbox } from "@/lib/email";
import { googleEnabled } from "@/lib/google";
import { safeNext } from "@/lib/safe-next";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create account" };
export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up">) {
  const { next: requested, email } = await searchParams;
  const next = safeNext(requested);
  if (await getSession()) redirect(next);
  return (
    <SignUpForm
      next={next}
      email={typeof email === "string" ? email : undefined}
      google={googleEnabled}
      localInbox={localInbox}
    />
  );
}
