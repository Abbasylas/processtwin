import type { Project, Scenario } from "./model";

export function applyScenario(project: Project, scenario: Scenario): Project {
  const resourceId = scenario.resourceId ?? project.resources[0]?.id;
  return {
    ...project,
    resources: project.resources.map((resource) =>
      resource.id === resourceId
        ? { ...resource, capacity: scenario.capacity }
        : resource,
    ),
  };
}
