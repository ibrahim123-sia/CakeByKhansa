import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import App from "./App";
import { store } from "./store";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        {/* Animations honour the visitor's reduced-motion setting. */}
        <MotionConfig reducedMotion="user">
          <App />
          <Toaster
            position="top-center"
            toastOptions={{
              style: { background: "#352621", color: "#FBF6F0", border: "none", borderRadius: "999px", fontFamily: "Poppins, sans-serif", fontSize: "13px" },
            }}
          />
        </MotionConfig>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
