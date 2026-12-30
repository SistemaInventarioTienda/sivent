import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "sonner";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />

    <Toaster
      position="bottom-right"
      richColors
      closeButton
      visibleToasts={3}
      duration={4000}
      toastOptions={{
        style: {
          fontFamily: "Poppins, sans-serif",
        },
      }}
    />
  </React.StrictMode>,
);
