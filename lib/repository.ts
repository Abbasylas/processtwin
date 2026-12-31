import { create } from "zustand";
import { workspaceStorage } from "./storage";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  type Automation,
  type Execution,
  type Member,
  type Run,
  type Scenario,
  type Report,
  type Project,
} from "./model";
import {
  createComparisonReport,
  type ScenarioResult,
} from "./comparison-report";
import { createDecisionDemos } from "./demos";
import { replaceOldDemos } from "./demo-migration";

const demos = createDecisionDemos();
export const sampleProjects = demos.projects;

type Notice = { id: string; text: string; created: string; read: boolean };
type Account = {
  name: string;
  email: string;
  organization: string;
  plan: string;
};
export type State = {
  projects: Project[];
  runs: Run[];
  scenarios: Scenario[];
  automations: Automation[];
  executions: Execution[];
  members: Member[];
  reports: Report[];
  notices: Notice[];
  account: Account;
};
type EntityKey = Exclude<keyof State, "account">;
interface WorkspaceRepository {
  save: <K extends EntityKey>(key: K, item: State[K][number]) => void;
  remove: <K extends EntityKey>(key: K, id: string) => void;
  saveAccount: (account: Partial<Account>) => void;
  readNotices: () => void;
  removeProject: (id: string) => void;
  saveScenarioComparison: (
    project: Project,
    baseline: Run,
    results: ScenarioResult[],
  ) => Report;
}
export const useRepository = create<State & WorkspaceRepository>()(
  persist(
    (set) => ({
      ...demos,
      members: [
        {
          id: "owner",
          name: "Alex Morgan",
          email: "alex@example.com",
          role: "Owner",
          status: "Active",
        },
      ],
      account: {
        name: "Alex Morgan",
        email: "alex@example.com",
        organization: "Acme Operations",
        plan: "Free",
      },
      save: (key, item) =>
        set((state) => ({
          [key]: state[key].some((entry) => entry.id === item.id)
            ? state[key].map((entry) => (entry.id === item.id ? item : entry))
            : [item, ...state[key]],
        })),
      saveScenarioComparison: (project, baseline, results) => {
        const report = createComparisonReport(project, baseline, results);
        set((state) => {
          if (!state.projects.some((item) => item.id === project.id))
            throw new Error(
              "The project was deleted while the comparison was running.",
            );
          const runs = [baseline, ...results.map((item) => item.result)];
          const runIds = new Set(runs.map((run) => run.id));
          return {
            runs: [...runs, ...state.runs.filter((run) => !runIds.has(run.id))],
            reports: [report, ...state.reports],
            scenarios: state.scenarios.map((current) => {
              const match = results.find(
                (item) => item.scenario.id === current.id,
              );
              if (!match) return current;
              const original = match.scenario;
              return current.interval === original.interval &&
                current.capacity === original.capacity &&
                current.resourceId === original.resourceId &&
                current.name === original.name
                ? { ...current, runId: match.result.id }
                : current;
            }),
          };
        });
        return report;
      },
      remove: (key, id) =>
        set((state) => ({
          [key]: state[key].filter((entry) => entry.id !== id),
        })),
      saveAccount: (account) =>
        set((state) => ({
          account: { ...state.account, ...account },
          members: state.members.map((member) =>
            member.role === "Owner"
              ? {
                  ...member,
                  name: account.name ?? member.name,
                  email: account.email ?? member.email,
                }
              : member,
          ),
        })),
      removeProject: (id) =>
        set((state) => {
          const runIds = new Set(
            state.runs
              .filter((run) => run.projectId === id)
              .map((run) => run.id),
          );
          const automationIds = new Set(
            state.automations
              .filter((item) => item.projectId === id)
              .map((item) => item.id),
          );
          return {
            projects: state.projects.filter((item) => item.id !== id),
            runs: state.runs.filter((item) => item.projectId !== id),
            scenarios: state.scenarios.filter((item) => item.projectId !== id),
            automations: state.automations.filter(
              (item) => item.projectId !== id,
            ),
            executions: state.executions.filter(
              (item) => !automationIds.has(item.automationId),
            ),
            reports: state.reports.filter((item) => !runIds.has(item.runId) && item.comparison?.projectId !== id),
          };
        }),
      readNotices: () =>
        set((state) => ({
          notices: state.notices.map((notice) => ({ ...notice, read: true })),
        })),
    }),
    {
      name: "processtwin-workspace-v1",
      version: 2,
      migrate: (persisted) =>
        replaceOldDemos((persisted ?? {}) as Partial<State>, demos),
      storage: createJSONStorage(() => workspaceStorage),
    },
  ),
);

export const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

export function downloadRun(run: Run) {
  const rows = [
    "minute,completed,waiting,active,cost_usd",
    ...run.frames.map((frame) =>
      [
        frame.minute,
        frame.completed,
        frame.waiting,
        frame.active,
        frame.cost.toFixed(2),
      ].join(","),
    ),
  ];
  const url = URL.createObjectURL(
    new Blob([rows.join("\n")], { type: "text/csv" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = run.name.replace(/[^a-z0-9]+/gi, "-") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
