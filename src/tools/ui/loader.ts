// Route-level lazy loading: one module per tool.
import { registerOfflineWorker } from "./offline";
const root = document.getElementById("tool-root") as HTMLElement;
const mods = import.meta.glob("./tools/*.ts");
registerOfflineWorker();
(async () => {
  try {
    const load = mods[`./tools/${root.dataset.mod}.ts`]; if (!load) throw new Error("module");
    const m: any = await load(); document.getElementById("tool-loading")?.remove(); await m.mount(root);
  } catch { root.replaceChildren(Object.assign(document.createElement("p"), { className: "res-msg st-unsupported", textContent: "Impossible de charger cet outil. Vérifiez votre connexion ou téléchargez les outils hors connexion depuis la page Outils." })); }
})();
