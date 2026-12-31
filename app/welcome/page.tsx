import Link from "next/link";
import { Brand } from "@/components/patterns";
import { ProcessArt } from "@/components/overview";
export default function Welcome() {
  return (
    <main id="main-content" className="content">
      <header className="panel-head">
        <Brand />
        <Link className="button outline" href="/sign-in">
          Sign in
        </Link>
      </header>
      <section className="hero" style={{ minHeight: 420, marginTop: 35 }}>
        <div className="hero-text">
          <span className="hero-kicker">YOUR OPERATIONS, EXPLAINED</span>
          <h1>
            Better decisions start
            <br />
            with a digital twin.
          </h1>
          <p>
            Model your process. Explore what happens next.
            <br />
            Build confidence before changing your operations.
          </p>
          <Link className="button primary" href="/onboarding">
            Start your workspace
          </Link>
        </div>
        <ProcessArt />
      </section>
      <div className="grid-cards">
        {[
          [
            "Model your operations",
            "Connect arrivals, activities, queues, resources, and decisions.",
          ],
          [
            "Test the possibilities",
            "Simulate staffing, demand, costs, and bottlenecks.",
          ],
          [
            "Automate your response",
            "Connect conditions to reports, scenarios, and notifications.",
          ],
        ].map(([title, text]) => (
          <article className="panel project-card" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
