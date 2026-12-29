import { createRoot } from "react-dom/client";

// The site's global styles, so activities look the same here as on the live site.
import "../../../../app/apps/web/src/App.css";
import "../../shared/registerScenes.js";
import { App } from "./App.js";

createRoot(document.getElementById("root")!).render(<App />);
