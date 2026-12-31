import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, pool } from "../db";
import * as tables from "../db/schema";
import * as automations from "../lib/data/automations";
import type { WorkspaceContext } from "../lib/data/context";
import * as projects from "../lib/data/projects";
import * as reports from "../lib/data/reports";
import * as runs from "../lib/data/runs";
import * as scenarios from "../lib/data/scenarios";
import * as workspaces from "../lib/data/workspaces";
import { settingsOf } from "../lib/settings";
import { defaultConfig, uid } from "../lib/model";

const people: string[] = [];
async function person() {
  const id = uid();
  people.push(id);
  await db
    .insert(tables.user)
    .values({ id, name: "Test person", email: id + "@example.com" });
  return { id, name: "Test person", workspaceName: "Test workspace" };
}
async function workspace(): Promise<WorkspaceContext> {
  const someone = await person();
  await workspaces.ensureWorkspace(someone);
  const [membership] = await workspaces.listMemberships(someone.id);
  return {
    organizationId: membership.id,
    userId: someone.id,
    role: membership.role,
  };
}
const example = async (context: WorkspaceContext, name = "Support") =>
  (await projects.listProjects(context)).find((item) =>
    item.name.startsWith(name),
  )!;
const editable = async (context: WorkspaceContext, id: string) => {
  const project = (await projects.getProject(context, id))!;
  const { version, name, description, graph, resources } = project;
  const settings = settingsOf(project);
  return { id, version, name, description, graph, resources, settings };
};

afterAll(async () => {
  for (const id of people) {
    for (const { id: organization } of await workspaces.listMemberships(id))
      await db
        .delete(tables.organization)
        .where(eq(tables.organization.id, organization));
    await db.delete(tables.user).where(eq(tables.user.id, id));
  }
  await pool.end();
});

describe("a new workspace", () => {
  it("is created once, with examples, even when setup runs in parallel", async () => {
    const someone = await person();
    await Promise.all(
      Array.from({ length: 5 }, () => workspaces.ensureWorkspace(someone)),
    );
    const memberships = await workspaces.listMemberships(someone.id);
    expect(memberships).toMatchObject([
      { name: "Test workspace", role: "owner" },
    ]);
    const context: WorkspaceContext = {
      organizationId: memberships[0].id,
      userId: someone.id,
      role: "owner",
    };
    expect(await projects.listProjects(context)).toHaveLength(3);
    const support = (await projects.getProject(
      context,
      (await example(context)).id,
    ))!;
    const options = await scenarios.listScenarios(context, support.id);
    const baseline = options.find(
      (item) => item.id === support.demo?.baselineScenarioId,
    );
    expect(baseline?.runId).toBeTruthy();
    expect(await runs.getRun(context, baseline!.runId!)).toBeTruthy();
  });
});

describe("separation between workspaces", () => {
  it("hides and protects everything that belongs to someone else", async () => {
    const [mine, theirs] = await Promise.all([workspace(), workspace()]);
    const { id } = await example(theirs);
    const [run] = await runs.listRuns(theirs, id);
    const [option] = await scenarios.listScenarios(theirs, id);
    const [workflow] = await automations.listAutomations(theirs, id);
    const reportId = await reports.createReport(theirs, run.id);

    expect(await projects.getProject(mine, id)).toBeNull();
    expect(await runs.listRuns(mine, id)).toEqual([]);
    expect(await runs.getRun(mine, run.id)).toBeNull();
    expect(await scenarios.listScenarios(mine, id)).toEqual([]);
    expect(await reports.getReport(mine, reportId)).toBeNull();
    expect(await automations.listAutomations(mine, id)).toEqual([]);

    const gone = /no longer exists/;
    const changes = await editable(theirs, id);
    await expect(projects.saveProject(mine, changes)).rejects.toThrow(gone);
    await expect(projects.duplicateProject(mine, id)).rejects.toThrow(gone);
    await expect(
      runs.runProject(mine, { projectId: id, ...defaultConfig }),
    ).rejects.toThrow(gone);
    await expect(reports.createReport(mine, run.id)).rejects.toThrow(gone);
    await expect(
      scenarios.createScenario(mine, { projectId: id, name: "Mine" }),
    ).rejects.toThrow(gone);
    await expect(
      scenarios.saveScenario(mine, {
        id: option.id,
        name: "Changed",
        interval: 1,
        capacity: 1,
      }),
    ).rejects.toThrow(gone);
    await expect(scenarios.compareScenarios(mine, id)).rejects.toThrow(gone);
    await expect(automations.runAutomation(mine, workflow.id)).rejects.toThrow(
      gone,
    );

    await projects.deleteProject(mine, id);
    await scenarios.deleteScenario(mine, option.id);
    await reports.deleteReport(mine, reportId);
    await automations.setAutomationEnabled(mine, workflow.id, false);
    await automations.deleteAutomation(mine, workflow.id);
    expect(await projects.getProject(theirs, id)).toBeTruthy();
    expect(await scenarios.listScenarios(theirs, id)).toContainEqual(option);
    expect(await reports.getReport(theirs, reportId)).toBeTruthy();
    expect(await automations.listAutomations(theirs, id)).toContainEqual(
      workflow,
    );
  });
});

describe("roles", () => {
  it("lets viewers read but never change anything", async () => {
    const owner = await workspace();
    const viewer: WorkspaceContext = { ...owner, role: "viewer" };
    const { id } = await example(viewer);
    const changes = await editable(viewer, id);
    const [run] = await runs.listRuns(viewer, id);
    const [option] = await scenarios.listScenarios(viewer, id);
    const [workflow] = await automations.listAutomations(viewer, id);
    const attempts = [
      () => projects.createProject(viewer, { name: "No", industry: "Retail", description: "" }),
      () => projects.saveProject(viewer, changes),
      () => projects.duplicateProject(viewer, id),
      () => projects.deleteProject(viewer, id),
      () => runs.runProject(viewer, { projectId: id, ...defaultConfig }),
      () => scenarios.createScenario(viewer, { projectId: id, name: "No" }),
      () => scenarios.saveScenario(viewer, { id: option.id, name: "No", interval: 1, capacity: 1 }),
      () => scenarios.deleteScenario(viewer, option.id),
      () => scenarios.compareScenarios(viewer, id),
      () => reports.createReport(viewer, run.id),
      () => reports.deleteReport(viewer, "any"),
      () => automations.createAutomation(viewer, id),
      () => automations.saveAutomation(viewer, { ...workflow }),
      () => automations.setAutomationEnabled(viewer, workflow.id, false),
      () => automations.deleteAutomation(viewer, workflow.id),
      () => automations.runAutomation(viewer, workflow.id),
    ];
    for (const attempt of attempts)
      await expect(attempt()).rejects.toThrow(/view-only/);
    const editor: WorkspaceContext = { ...owner, role: "editor" };
    await expect(workspaces.listPendingInvitations(editor)).rejects.toThrow(
      /owner/,
    );
  });
});

describe("working on a project", () => {
  it("refuses a save based on an old version", async () => {
    const context = await workspace();
    const { id } = await example(context);
    const changes = await editable(context, id);
    await projects.saveProject(context, { ...changes, name: "First save" });
    await expect(
      projects.saveProject(context, { ...changes, name: "Stale save" }),
    ).rejects.toThrow(/Someone else/);
    expect((await projects.getProject(context, id))?.name).toBe("First save");
  });

  it("uses the company's own costs and keeps options on its normal demand", async () => {
    const context = await workspace();
    const { id } = await example(context);
    const changes = await editable(context, id);
    await projects.saveProject(context, {
      ...changes,
      settings: {
        ...changes.settings,
        currency: "EUR",
        interval: 5,
        fixedCost: 50,
        valuePerItem: 10,
      },
    });
    const options = await scenarios.listScenarios(context, id);
    expect(options.map((item) => item.interval)).toEqual([5, 5]);
    const report = await reports.getReport(
      context,
      await scenarios.compareScenarios(context, id),
    );
    const { baseline, checks } = report!.comparison!;
    expect(baseline.config.interval).toBe(5);
    expect(baseline.breakdown).toMatchObject({
      fixed: 50,
      settings: { currency: "EUR", valuePerItem: 10 },
    });
    // One person at 30 an hour for eight hours, plus the other costs.
    expect(baseline.cost).toBeCloseTo(290);
    expect(checks?.tried).toBeGreaterThan(1);
  });

  it("gives a copy its own scenarios", async () => {
    const context = await workspace();
    const { id } = await example(context);
    const copyId = await projects.duplicateProject(context, id);
    const copy = (await projects.getProject(context, copyId))!;
    const original = await scenarios.listScenarios(context, id);
    const copied = await scenarios.listScenarios(context, copyId);
    expect(copied).toHaveLength(original.length);
    expect(copied.map((item) => item.id)).toContain(
      copy.demo?.baselineScenarioId,
    );
    expect(original.map((item) => item.id)).not.toContain(
      copy.demo?.baselineScenarioId,
    );
  });

  it("saves a comparison and marks a draft as active", async () => {
    const context = await workspace();
    const id = await projects.createProject(context, {
      name: "New process",
      industry: "Retail",
      description: "",
    });
    expect((await projects.getProject(context, id))?.status).toBe("Draft");
    await scenarios.createScenario(context, { projectId: id, name: "Option" });
    const reportId = await scenarios.compareScenarios(context, id);
    const report = await reports.getReport(context, reportId);
    expect(report?.comparison?.scenarios).toHaveLength(1);
    expect(await runs.listRuns(context, id)).toHaveLength(2);
    const [option] = await scenarios.listScenarios(context, id);
    expect(option.runId).toBeTruthy();
    expect((await projects.getProject(context, id))?.status).toBe("Active");
  });

  it("runs completed-simulation automations and records them", async () => {
    const context = await workspace();
    const { id } = await example(context);
    const run = await runs.runProject(context, {
      projectId: id,
      ...defaultConfig,
    });
    await automations.dispatchRunCompleted(context, run);
    const [execution] = await automations.listExecutions(context, id);
    expect(execution).toMatchObject({ status: "Completed" });
  });

  it("removes everything belonging to a deleted project", async () => {
    const context = await workspace();
    const { id } = await example(context);
    const [run] = await runs.listRuns(context, id);
    const reportId = await reports.createReport(context, run.id);
    await projects.deleteProject(context, id);
    expect(await runs.getRun(context, run.id)).toBeNull();
    expect(await reports.getReport(context, reportId)).toBeNull();
    expect(await scenarios.listScenarios(context, id)).toEqual([]);
    expect(await automations.listAutomations(context, id)).toEqual([]);
  });
});
