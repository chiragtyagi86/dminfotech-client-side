import { Check, Moon, Sun } from "lucide-react";
import { useTheme } from "./context";
import { Brand } from "./PanelShell";
import { IconButton } from "./ui";

/** Login screen shared by both panels: brand on the left, form on the right. */
export default function AuthLayout({ headline, points, title, description, children }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="dm-auth">
      <aside>
        <Brand />
        <div>
          <h2>{headline}</h2>
          <ul>
            {points.map((point) => <li key={point}><Check size={16} aria-hidden="true" /> {point}</li>)}
          </ul>
        </div>
        <small>Dhanamitra Infotech LLP</small>
      </aside>
      <main>
        <IconButton
          label={theme === "dark" ? "Use light theme" : "Use dark theme"}
          icon={theme === "dark" ? Sun : Moon}
          size={17}
          className="dm-auth-theme"
          onClick={toggleTheme}
        />
        <div className="dm-auth-form">
          <h1>{title}</h1>
          <p className="dm-muted">{description}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
