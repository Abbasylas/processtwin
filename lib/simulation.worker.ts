import { simulate } from "./simulation";
import type { Project, RunConfig } from "./model";
self.onmessage = ({
  data,
}: MessageEvent<{ project: Project; config: RunConfig }>) => {
  try {
    self.postMessage({ result: simulate(data.project, data.config) });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : "Simulation failed.",
    });
  }
};
