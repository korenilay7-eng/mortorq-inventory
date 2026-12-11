import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./style.css";

createRoot(document.getElementById("root")!).render(<App />);
