import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FinishSignUpForm } from "@/components/auth/finish-sign-up-form";
import { auth } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { verifiedEmail } from "@/lib/sign-up";

export const metadata: Metadata = {
  title: "Finish your account",
  referrer: "no-referrer", // The address contains the sign-up token.
};
export default async function FinishSignUpPage({
  searchParams,
}: PageProps<"/sign-up/finish">) {
  const { token, next: requested } = await searchParams;
  const next = safeNext(requested);
  const context = await auth.$context;
  const email =
    typeof token === "string"
      ? await verifiedEmail(token, context.secret)
      : undefined;
  const query = new URLSearchParams();
  if (next !== "/projects") query.set("next", next);
  if (typeof token !== "string" || !email)
    return (
      <div className="auth-panel">
        <h1>This link has expired</h1>
        <p className="muted">
          Confirmation links work for one hour. You can request another.
        </p>
        <Link href={"/sign-up?" + query}>Send a new link</Link>
      </div>
    );
  // The link was used already, so the account is waiting for a sign-in.
  if (await context.internalAdapter.findUserByEmail(email)) {
    query.set("email", email);
    redirect("/sign-in?" + query);
  }
  return <FinishSignUpForm email={email} token={token} next={next} />;
}
