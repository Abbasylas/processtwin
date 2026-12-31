import { uid, type Project, type Run, type RunConfig } from "./model";
export function runInWorker(
  project: Project,
  config: RunConfig,
  name: string,
): Promise<Run> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./simulation.worker.ts", import.meta.url),
    );
    const timer = window.setTimeout(
      () => finish(new Error("The simulation timed out.")),
      30000,
    );
    function finish(
      error?: Error,
      result?: Omit<Run, "id" | "name" | "created">,
    ) {
      window.clearTimeout(timer);
      worker.terminate();
      if (error || !result)
        reject(error ?? new Error("No simulation results were returned."));
      else
        resolve({
          ...result,
          id: uid(),
          name,
          created: new Date().toISOString(),
        });
    }
    worker.onmessage = ({ data }) =>
      data.error
        ? finish(new Error(data.error))
        : finish(undefined, data.result);
    worker.onerror = () =>
      finish(new Error("The simulation worker could not complete the run."));
    worker.postMessage({ project, config });
  });
}
