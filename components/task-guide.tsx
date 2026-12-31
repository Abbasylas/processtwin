import type { ReactNode } from "react";
import { BookOpen, ChevronDown } from "lucide-react";

type GuideStep = { title: string; text: string };
export function TaskGuide({
  title,
  introduction,
  steps,
  example,
  troubleshooting,
}: {
  title: string;
  introduction: string;
  steps: GuideStep[];
  example?: ReactNode;
  troubleshooting: string;
}) {
  return (
    <details className="panel task-guide" open>
      <summary>
        <BookOpen size={18} />
        <span>{title}</span>
        <ChevronDown className="guide-chevron" size={17} />
      </summary>
      <div className="task-guide-body">
        <p>{introduction}</p>
        <ol>
          {steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        {example && (
          <div className="guide-example">
            <h3>Try this first</h3>
            {example}
          </div>
        )}
        <div className="guide-help">
          <h3>If you get stuck</h3>
          <p>{troubleshooting}</p>
        </div>
      </div>
    </details>
  );
}
