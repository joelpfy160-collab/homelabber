import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { queryClient } from "./lib/queryClient";

// Seed the same record used for the initial article before React takes over.
// This avoids replacing readable server HTML with a loading skeleton.
const initialGuide = document.getElementById("initial-guide");
if (initialGuide?.textContent) {
  const guide = JSON.parse(initialGuide.textContent);
  queryClient.setQueryData([`/api/guides/${guide.slug}`], guide);
  initialGuide.remove();
}

createRoot(document.getElementById("root")!).render(<App />);
