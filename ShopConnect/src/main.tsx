import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
// PWA Install prompt handling
window.addEventListener('beforeinstallprompt', (event: Event) => {
  event.preventDefault();
  // Store the event for later use in the install dialog
  (window as any).beforeinstallprompt = event;
});
