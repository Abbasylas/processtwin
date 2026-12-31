import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/patterns";
import { getSession } from "@/lib/session";

export default async function Home() {
  if (await getSession()) redirect("/projects");
  return (
    <main id="main-content" className="landing">
      <header className="panel-head">
        <Brand />
        <Link href="/sign-in">Sign in</Link>
      </header>
      <section>
        <h1>Try the change before you make it.</h1>
        <p>
          Draw how your work flows, then see what one more person, a second
          machine or a busier day would do to waiting times and cost.
        </p>
        <Link className="button primary" href="/sign-up">
          Create an account
        </Link>
      </section>
    </main>
  );
}
