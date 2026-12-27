  import { createRoot } from "react-dom/client";
  import App from "./app/App";
  import { LanguageProvider } from "./lib/i18n";
  import { UiThemeProvider } from "./lib/uiTheme";
  import "./styles/index.css";
  import "./styles/ui2.css";
  import "./styles/themes.css";
  import "./styles/dark.css";

  createRoot(document.getElementById("root")!).render(
    <LanguageProvider>
      <UiThemeProvider>
        <App />
      </UiThemeProvider>
    </LanguageProvider>
  );
