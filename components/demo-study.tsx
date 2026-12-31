"use client";
import Link from "next/link";
import { useRepository, money } from "@/lib/repository";
import type { Project } from "@/lib/model";

export function DemoStudy({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) {
  const repository = useRepository();
  if (!project.demo) return null;
  const demo = project.demo;
  const baselineScenario = repository.scenarios.find(
    (item) => item.id === demo.baselineScenarioId,
  );
  const alternativeScenario = repository.scenarios.find(
    (item) => item.id === demo.alternativeScenarioId,
  );
  const baseline = repository.runs.find(
    (item) => item.id === baselineScenario?.runId,
  );
  const alternative = repository.runs.find(
    (item) => item.id === alternativeScenario?.runId,
  );
  return (
    <section className={"demo-study " + (compact ? "demo-compact" : "")}>
      <p className="demo-label">WORKING DEMO</p>
      <h3>{demo.question}</h3>
      <p>{demo.change}</p>
      {baseline && alternative ? (
        <>
          <div className="demo-results">
            <div>
              <span>Baseline completed</span>
              <strong>{baseline.completed}</strong>
              <small>{baseline.averageWait.toFixed(1)} min mean wait</small>
            </div>
            <div>
              <span>Alternative completed</span>
              <strong>{alternative.completed}</strong>
              <small>{alternative.averageWait.toFixed(1)} min mean wait</small>
            </div>
          </div>
          <p>
            <strong>
              {alternative.completed - baseline.completed} additional
              completions
            </strong>{" "}
            in the same 480-minute experiment.
          </p>
          {!compact && (
            <p>
              Operating cost changes from {money(baseline.cost)} to{" "}
              {money(alternative.cost)}. Cost per completion changes from{" "}
              {baseline.completed
                ? money(baseline.cost / baseline.completed)
                : "—"}{" "}
              to{" "}
              {alternative.completed
                ? money(alternative.cost / alternative.completed)
                : "—"}
              .
            </p>
          )}
        </>
      ) : (
        <p>Compare the prepared scenarios to generate updated results.</p>
      )}
      {!compact && <p>{demo.takeaway}</p>}
      <div className="demo-links">
        {compact && (
          <Link
            href={"/scenarios?project=" + project.id}
            className="button primary"
          >
            Compare this demo
          </Link>
        )}
        {baseline && (
          <Link
            href={"/simulations?run=" + baseline.id}
            className="button outline"
          >
            Play baseline
          </Link>
        )}
      </div>
      <p className="demo-disclosure">
        Simulated examples with shared demand and seed 42. Costs include busy
        resource time and consumed stock. Rerun the scenarios to test the
        assumptions.
      </p>
    </section>
  );
}

export function DemoOverview() {
  const projects = useRepository((state) => state.projects).filter(
    (project) => project.demo,
  );
  if (!projects.length) return null;
  return (
    <section className="panel section-gap demo-overview">
      <div className="panel-head">
        <div>
          <h2>See a decision before you make it</h2>
          <p>
            Connected experiments show where staffing, stock, and process
            capacity change the outcome. Choose Compare this demo, then Compare
            scenarios to rerun the prepared alternatives.
          </p>
        </div>
      </div>
      <div className="grid-cards panel-body">
        {projects.map((project) => (
          <div className="demo-overview-card" key={project.id}>
            <h3>{project.name}</h3>
            <DemoStudy project={project} compact />
          </div>
        ))}
      </div>
    </section>
  );
}
