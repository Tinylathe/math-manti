// Heavy computations run here so the page stays responsive and can cancel them (worker.terminate()).
import { factorize } from "../math/arith";
import { simulate, reviveSpec } from "../math/combi";
import { ToolError } from "../math/result";
self.onmessage = (e: MessageEvent) => {
  const { task, payload } = e.data;
  try {
    if (task === "factor") { const r = factorize(payload.n, payload.iterations); (self as any).postMessage({ result: { complete: r.complete, factors: [...r.factors], remaining: r.remaining } }); }
    else if (task === "simulate") { const r = simulate(reviveSpec(payload.spec), payload.trials, payload.seed); (self as any).postMessage({ result: { counts: [...r.counts], done: r.done } }); }
    else throw new Error("task");
  } catch (err) { (self as any).postMessage({ error: err instanceof ToolError ? { status: err.status, message: err.message } : { status: "invalid_input", message: "Expression invalide." } }); }
};
