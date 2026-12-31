import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/patterns";
import { createExamples } from "@/lib/examples";
import type { Run } from "@/lib/model";
import { getSession } from "@/lib/session";
import { settingsOf } from "@/lib/settings";
import { describeOption } from "@/lib/verdict";

// The figures on this page come from the same engine people use inside.
const examples = createExamples();
const { comparison } = examples.reports[0];
const answer = describeOption(
  comparison!.baseline,
  comparison!.scenarios[0],
  settingsOf(examples.projects[0]),
);
const [before, after] = [
  comparison!.baseline.runId,
  comparison!.scenarios[0].runId,
].map((id) => examples.runs.find((run) => run.id === id)!);

const width = 640;
const height = 220;
const longest = Math.max(...before.frames.map((frame) => frame.waiting));
const shift = before.config.minutes;
const path = (run: Run) =>
  run.frames
    .map(
      (frame, index) =>
        (index ? "L" : "M") +
        ((frame.minute / shift) * width).toFixed(1) +
        " " +
        (height - (frame.waiting / longest) * height).toFixed(1),
    )
    .join("");
const left = (run: Run) => run.frames.at(-1)!.waiting;

export default async function Home() {
  if (await getSession()) redirect("/projects");
  return (
    <div className="landing">
      <header>
        <Brand />
        <Link href="/sign-in">Sign in</Link>
      </header>
      <main id="main-content">
        <section className="landing-intro">
          <h1>Try the change before you make it.</h1>
          <p>
            Draw how your work flows, then see what one more person, a second
            machine or a busier day would do to waiting times and cost.
          </p>
          <Link className="button primary" href="/sign-up">
            Create an account
          </Link>
        </section>
        <figure className="landing-example">
          <figcaption>
            <h2>A support desk, one eight-hour shift</h2>
            <p className="answer">{answer}</p>
          </figcaption>
          <svg
            viewBox={`0 -14 ${width} ${height + 40}`}
            role="img"
            aria-label={
              "Requests waiting during the shift. With one specialist the queue grows to " +
              left(before) +
              ". With two it ends at " +
              left(after) +
              "."
            }
          >
            <line x1="0" x2={width} y1={height} y2={height} className="axis" />
            <path d={path(before)} className="line-before" />
            <path d={path(after)} className="line-after" />
            <text x={width} y="-2" textAnchor="end" className="label-before">
              One specialist: {left(before)} waiting
            </text>
            <text
              x={width}
              y={height - 16}
              textAnchor="end"
              className="label-after"
            >
              Two specialists: {left(after)} waiting
            </text>
            <text x="0" y={height + 20}>
              Start
            </text>
            <text x={width} y={height + 20} textAnchor="end">
              End of shift
            </text>
          </svg>
          <p className="muted">
            A simulated example. It is waiting in your workspace when you sign
            up, along with two others.
          </p>
        </figure>
        <section className="landing-steps">
          <div>
            <h2>Draw it</h2>
            <p>
              Start from a template for your industry. Set how long each step
              takes and who does it.
            </p>
          </div>
          <div>
            <h2>Run it</h2>
            <p>
              Play back a shift and watch where the queue builds, minute by
              minute.
            </p>
          </div>
          <div>
            <h2>Compare options</h2>
            <p>
              Test each idea under the same conditions and get an answer in
              plain words, with the figures behind it.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
