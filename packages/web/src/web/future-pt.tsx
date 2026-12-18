import { createRoot } from "react-dom/client";
import { FutureScene } from "./components/future-scene";
import { NoraParticles } from "./components/nora-particles";
import { BlueprintPhotos } from "./components/blueprint-photos";

const ALDEIA = [
  { src: "/aldeia/guia.jpg", label: "Casa da Guia · Fox Village" },
  { src: "/aldeia/piscina.jpg", label: "A piscina e a aldeia" },
  { src: "/aldeia/beiras.jpg", label: "Casa das Beiras · caminhos de granito" },
  { src: "/aldeia/altar.jpg", label: "Casa do Altar · pátio de pedra" },
  { src: "/aldeia/domingos.jpg", label: "Casa S. Domingos" },
];
const mount = (id: string, node: JSX.Element) => { const el = document.getElementById(id); if (el) createRoot(el).render(node); };
mount("nx-future", <FutureScene />);
mount("nora-px", <NoraParticles caption="Olá. Sou a Nora, uma IA. Observo os humanos." />);
mount("aldeia-bp", <BlueprintPhotos shots={ALDEIA} />);
