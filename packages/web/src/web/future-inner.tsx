import { createRoot } from "react-dom/client";
import { FutureScene } from "./components/future-scene";
const el = document.createElement("div");
el.id = "nx-future";
document.body.prepend(el);
document.documentElement.classList.add("nx-inner");
createRoot(el).render(<FutureScene soft />);
