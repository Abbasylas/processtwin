import type { Metadata } from "next";
import { PageTitle } from "@/components/patterns";

export const metadata: Metadata = { title: "Help" };
const topics = [
  [
    "Describe the process",
    "Open a project and arrange its steps from arrival to exit. Drag from the right edge of one step to the left edge of the next to connect them. Every arrival needs a path to an exit.",
  ],
  [
    "Set people, equipment and stock",
    "Under Resources, say how many people or machines can work at once and what they cost per hour. Stock runs down as it is used and is not refilled during a run. Then select a step and choose what it needs.",
  ],
  [
    "Split the flow",
    "When a step has several ways out, each has a weight. Weights of 3 and 1 send about three quarters one way and a quarter the other. A weight of 0 closes that route.",
  ],
  [
    "Run it",
    "A smaller number of minutes between arrivals means more demand. Processing times vary by up to 20% around the time you set. The same seed always gives the same result.",
  ],
  [
    "Read the result",
    "Average wait counts only work that was started. Work still queued at the end is shown separately. Cost covers the hours people and equipment were busy, plus stock used.",
  ],
  [
    "Compare options",
    "Under Scenarios, each option changes one resource or the arrival rate. Comparing runs today’s process and every option under the same conditions, then saves a report.",
  ],
  [
    "Automate a reaction",
    "An automation can save a report, add an option or notify the workspace when the average wait passes a limit. A limit needs both a Yes and a No route.",
  ],
] as const;
export default function HelpPage() {
  return (
    <>
      <PageTitle title="Help" description="How ProcessTwin works, in order." />
      <div className="docs-body">
        {topics.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
    </>
  );
}
