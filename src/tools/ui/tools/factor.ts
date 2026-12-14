import { h, formTool, R, ok, BI, runWorker, ToolError, Job } from "../kit";
import { PRIME_LIMIT, fmtFactors } from "../../math/arith";
import { guard, fail } from "../../math/result";
const divRows = (fs: [bigint, number][], n: bigint) => { const tau = fs.reduce((a, [, k]) => a * (k + 1), 1), sigma = fs.reduce((a, [p, k]) => a * ((p ** BigInt(k + 1) - 1n) / (p - 1n)), 1n);
  let ds: bigint[] = [1n]; if (tau <= 400) for (const [p, k] of fs) ds = ds.flatMap(d => Array.from({ length: k + 1 }, (_, e) => d * p ** BigInt(e))); ds.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return [R("Nombre de diviseurs positifs", `${fs.map(([, k]) => `(${k} + 1)`).join(" × ")} = ${tau}`, "exact"), R("Somme des diviseurs positifs", `${fs.map(([p, k]) => `(${p}^${k + 1} − 1)/(${p} − 1)`).join(" × ")} = ${sigma}`, "exact"),
    R(`Diviseurs positifs de ${n}`, tau <= 400 ? ds.join(" ; ") : `${tau} diviseurs (liste non affichée)`, "exact"), R("Principe", "Si n = p₁^k₁ × … × pᵣ^kᵣ, chaque diviseur positif s'écrit p₁^e₁ × … × pᵣ^eᵣ avec 0 ≤ eᵢ ≤ kᵢ : il y en a (k₁+1)…(kᵣ+1), et leur somme vaut le produit des (pᵢ^(kᵢ+1) − 1)/(pᵢ − 1).", "info")]; };
export function mount(root: HTMLElement) {
  let job: Job<any> | null = null; const status = h("p", { class: "small", role: "status", "aria-live": "polite" }); const cancel = h("button", { type: "button", class: "btn quiet", hidden: true }, "Annuler le calcul");
  formTool(root, { fields: [{ id: "n", label: `Entier n (2 ≤ n < 3,3·10²⁴)`, pad: false, placeholder: "ex. 600851475143" }],
    run: f => { const n = BI(f, "n"); if (n < 2n) throw new ToolError("invalid_input", "Entrez un entier supérieur ou égal à 2."); if (n >= PRIME_LIMIT) throw new ToolError("resource_limit", "Entier hors de la plage prise en charge (inférieur à 3,3·10²⁴).");
      return { status: "success", rows: [R("État", "Calcul en cours dans un processus séparé…")], warnings: [], data: { n } } as any; },
    after: (res, out) => {
      const n = (res as any).data.n as bigint; job?.cancel(); status.textContent = "Calcul en cours…"; cancel.hidden = false;
      job = runWorker<any>("factor", { n, iterations: 4_000_000 }, 25000); cancel.onclick = () => { job?.cancel(); status.textContent = "Calcul annulé."; cancel.hidden = true; out.replaceChildren(); };
      job.promise.then(r => {
        cancel.hidden = true; status.textContent = ""; const map = new Map<bigint, number>(r.factors); let prod = 1n; for (const [p, k] of map) prod *= p ** BigInt(k); for (const x of r.remaining) prod *= x;
        const verified = prod === n; const txt = fmtFactors(map);
        const rows = r.complete ? [R("Décomposition", `${n} = ${txt}`, "exact"), R("Facteurs premiers", [...map.keys()].map(String).join(", ")), R("Vérification", `${txt.replace(/\^(\d+)/g, "^$1")} = ${prod} ${verified ? "✔" : "✘"}`), ...divRows([...map] as [bigint, number][], n)]
          : [R("Facteurs premiers trouvés", txt || "aucun"), R("Facteurs restants (non décomposés, composés)", r.remaining.map(String).join(" ; ")), R("Statut", "Décomposition incomplète : la limite de calcul a été atteinte.")];
        out.replaceChildren(); (out as any).append(...[]); import("../kit").then(k => k.renderResult(out, r.complete ? ok(rows) : fail("resource_limit", "Limite de calcul atteinte : décomposition incomplète.", rows)));
      }).catch(e => { cancel.hidden = true; status.textContent = ""; import("../kit").then(k => k.renderResult(out, guard(() => { throw e; }))); });
    } });
  root.append(status, cancel);
}
