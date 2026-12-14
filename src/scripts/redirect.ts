// Old page addresses (serie/, 1sm/) lead to the exercise browser, keeping the query string.
import { BASE, IDX } from "./data";
const to = document.body.dataset.to || "parcourir/";
location.replace(BASE + to + IDX + location.search + location.hash);
