"use server";
import { isAPIError } from "better-auth/api";
import { refresh, revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "./auth";
import * as automations from "./data/automations";
import { UserError, type WorkspaceContext } from "./data/context";
import { markNoticesSeen } from "./data/notices";
import * as projects from "./data/projects";
import * as reports from "./data/reports";
import { runProject } from "./data/runs";
import * as scenarios from "./data/scenarios";
import { requireWorkspace } from "./session";
import {
  automationChanges,
  automationSwitch,
  newProject,
  newScenario,
  projectChanges,
  reference,
  runRequest,
  scenarioChanges,
  type AutomationChanges,
  type ProjectChanges,
} from "./validation";

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

/** Checks the session and the input, then turns known errors into messages. */
async function perform<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  work: (context: WorkspaceContext, value: z.infer<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  const { context } = await requireWorkspace();
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the values you entered.",
    };
  try {
    const data = await work(context, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function createProjectAction(input: z.infer<typeof newProject>) {
  return perform(newProject, input, projects.createProject);
}
export async function saveProjectAction(
  input: ProjectChanges,
) {
  return perform(projectChanges, input, projects.saveProject);
}
export async function duplicateProjectAction(id: string) {
  return perform(reference, id, projects.duplicateProject);
}
export async function deleteProjectAction(id: string) {
  return perform(reference, id, projects.deleteProject);
}

export async function runProjectAction(input: z.infer<typeof runRequest>) {
  return perform(runRequest, input, async (context, request) => {
    const run = await runProject(context, request);
    try {
      await automations.dispatchRunCompleted(context, run);
    } catch (error) {
      // The run is saved; a broken automation must not hide its result.
      console.error(error);
    }
    return run.id;
  });
}

export async function createScenarioAction(input: z.infer<typeof newScenario>) {
  return perform(newScenario, input, scenarios.createScenario);
}
export async function saveScenarioAction(
  input: z.infer<typeof scenarioChanges>,
) {
  return perform(scenarioChanges, input, scenarios.saveScenario);
}
export async function deleteScenarioAction(id: string) {
  return perform(reference, id, scenarios.deleteScenario);
}
export async function compareScenariosAction(projectId: string) {
  return perform(reference, projectId, scenarios.compareScenarios);
}

export async function createReportAction(runId: string) {
  return perform(reference, runId, reports.createReport);
}
export async function deleteReportAction(id: string) {
  return perform(reference, id, reports.deleteReport);
}

export async function createAutomationAction(projectId: string) {
  return perform(reference, projectId, automations.createAutomation);
}
export async function saveAutomationAction(
  input: AutomationChanges,
) {
  return perform(automationChanges, input, automations.saveAutomation);
}
export async function setAutomationEnabledAction(
  input: z.infer<typeof automationSwitch>,
) {
  return perform(automationSwitch, input, (context, { id, enabled }) =>
    automations.setAutomationEnabled(context, id, enabled),
  );
}
export async function deleteAutomationAction(id: string) {
  return perform(reference, id, automations.deleteAutomation);
}
export async function runAutomationAction(id: string) {
  return perform(reference, id, automations.runAutomation);
}

export async function markNoticesSeenAction() {
  const { context } = await requireWorkspace();
  await markNoticesSeen(context);
  refresh();
}

/** For people who joined with Google and have no password yet. */
export async function setPasswordAction(
  newPassword: string,
): Promise<{ error: { message?: string } | null }> {
  try {
    await auth.api.setPassword({
      body: { newPassword },
      headers: await headers(),
    });
    return { error: null };
  } catch (error) {
    if (isAPIError(error)) return { error: { message: error.message } };
    console.error(error);
    return { error: { message: "Something went wrong. Please try again." } };
  }
}
