import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";
import type {
  Automation,
  Execution,
  Frame,
  Graph,
  Industry,
  Project,
  Report,
  Resource,
  RunConfig,
  Breakdown,
  Settings,
} from "../lib/model";
import { organization, user } from "./auth-schema";

export * from "./auth-schema";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const organizationId = () =>
  text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });
const projectId = () =>
  text("project_id")
    .notNull()
    .references(() => project.id, { onDelete: "cascade" });

export const project = pgTable(
  "project",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    name: text("name").notNull(),
    industry: text("industry").$type<Industry>().notNull(),
    description: text("description").notNull().default(""),
    status: text("status").$type<Project["status"]>().notNull(),
    graph: jsonb("graph").$type<Graph>().notNull(),
    resources: jsonb("resources").$type<Resource[]>().notNull(),
    // Missing on projects from before companies could state their costs.
    settings: jsonb("settings").$type<Settings>(),
    demo: jsonb("demo").$type<Project["demo"]>(),
    // Raised on every save so a stale editor cannot overwrite newer work.
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("project_organization_idx").on(table.organizationId)],
);

export const run = pgTable(
  "run",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    projectId: projectId(),
    name: text("name").notNull(),
    config: jsonb("config").$type<RunConfig>().notNull(),
    completed: integer("completed").notNull(),
    waiting: integer("waiting").notNull(),
    averageWait: doublePrecision("average_wait").notNull(),
    cost: doublePrecision("cost").notNull(),
    utilization: doublePrecision("utilization").notNull(),
    bottleneck: text("bottleneck").notNull(),
    frames: jsonb("frames").$type<Frame[]>().notNull(),
    graph: jsonb("graph").$type<Graph>(),
    breakdown: jsonb("breakdown").$type<Breakdown>(),
    createdAt: createdAt(),
  },
  (table) => [index("run_project_idx").on(table.projectId, table.createdAt)],
);

export const scenario = pgTable(
  "scenario",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    projectId: projectId(),
    name: text("name").notNull(),
    interval: doublePrecision("interval").notNull(),
    capacity: integer("capacity").notNull(),
    resourceId: text("resource_id"),
    runId: text("run_id").references(() => run.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (table) => [index("scenario_project_idx").on(table.projectId)],
);

export const report = pgTable(
  "report",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    projectId: projectId(),
    runId: text("run_id")
      .notNull()
      .references(() => run.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    comparison: jsonb("comparison").$type<Report["comparison"]>(),
    createdAt: createdAt(),
  },
  (table) => [index("report_project_idx").on(table.projectId)],
);

export const automation = pgTable(
  "automation",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    projectId: projectId(),
    name: text("name").notNull(),
    enabled: boolean("enabled").notNull().default(false),
    trigger: text("trigger").$type<Automation["trigger"]>().notNull(),
    graph: jsonb("graph").$type<Graph>().notNull(),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
  },
  (table) => [index("automation_project_idx").on(table.projectId)],
);

export const execution = pgTable(
  "execution",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    automationId: text("automation_id")
      .notNull()
      .references(() => automation.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: text("status").$type<Execution["status"]>().notNull(),
    logs: jsonb("logs").$type<string[]>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("execution_automation_idx").on(table.automationId)],
);

export const notice = pgTable(
  "notice",
  {
    id: text("id").primaryKey(),
    organizationId: organizationId(),
    projectId: text("project_id").references(() => project.id, {
      onDelete: "cascade",
    }),
    text: text("text").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("notice_organization_idx").on(table.organizationId)],
);

// Notices are shared by a workspace, but each person reads them separately.
export const noticeSeen = pgTable(
  "notice_seen",
  {
    organizationId: organizationId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.userId] })],
);
