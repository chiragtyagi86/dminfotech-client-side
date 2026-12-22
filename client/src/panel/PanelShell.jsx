import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ExternalLink, KeyRound, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from "lucide-react";
import { useTheme } from "./context";
import CommandMenu from "./CommandMenu";
import { IconButton } from "./ui";

const COLLAPSE_KEY = "dm-panel-collapsed";

function savedCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

/** The logo image, cropped to the emblem with `mark`. */
export function Brand({ mark = false }) {
  return (
    <span className={`dm-logo ${mark ? "is-mark" : ""}`}>
      <img src="/logo.svg" alt="Dhanamitra Infotech" />
    </span>
  );
}

function matches(item, { pathname, search }) {
  const [path, query] = item.href.split("?");
  if (item.exact ? pathname !== path : pathname !== path && !pathname.startsWith(`${path}/`)) return false;
  if (!query) return true;
  const tab = new URLSearchParams(search).get("tab");
  return tab ? tab === new URLSearchParams(query).get("tab") : Boolean(item.isDefault);
}

function NavLink({ item, active }) {
  const Icon = item.icon;
  return (
    <Link to={item.href} title={item.label} className={`dm-navlink ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined}>
      <Icon size={17} aria-hidden="true" />
      <span>{item.label}</span>
      {item.count > 0 && <b>{item.count}</b>}
    </Link>
  );
}

/**
 * nav: [{ label, icon, items: [{ label, href, icon, exact?, isDefault?, count? }] }]
 * Desktop lists every page in the sidebar. Phones show sections in a bottom bar and the
 * pages of the current section in a strip. actions: extra search entries, same shape as items.
 */
export default function PanelShell({ name, home, nav, actions = [], user, onLogout, onChangePassword, children }) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(savedCollapsed);
  const [searchOpen, setSearchOpen] = useState(false);

  const section = nav.find((s) => s.items.some((item) => matches(item, location)));
  const current = section?.items.find((item) => matches(item, location));

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        // Do not stack the menu on top of an open modal.
        setSearchOpen((open) => !open && !document.querySelector("dialog[open]"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      // Layout still changes for this visit.
    }
  }

  return (
    <div className={`dm-shell ${collapsed ? "is-collapsed" : ""}`}>
      <a href="#dm-main" className="dm-skip">Skip to content</a>

      <aside className="dm-side">
        <Link to={home}><Brand /></Link>
        <nav aria-label={name}>
          {nav.map((s) => (
            <div key={s.label}>
              {s.items.length > 1 && <h2>{s.label}</h2>}
              {s.items.map((item) => <NavLink key={item.href} item={item} active={item === current} />)}
            </div>
          ))}
        </nav>
      </aside>

      <div className="dm-main">
        <header className="dm-topbar">
          <Link to={home}><Brand mark /></Link>
          <IconButton className="dm-toggle" label={collapsed ? "Expand sidebar" : "Collapse sidebar"} icon={collapsed ? PanelLeftOpen : PanelLeftClose} size={18} onClick={toggleSidebar} />
          <div className="dm-crumbs">
            {section && section.label !== current.label && <span>{section.label}</span>}
            <strong>{current?.label || name}</strong>
          </div>
          <button type="button" className="dm-search-btn" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={() => setSearchOpen(true)}>
            <Search size={16} aria-hidden="true" />
            <span>Search</span>
            <kbd>{/Mac|iP/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <IconButton label={theme === "dark" ? "Use light theme" : "Use dark theme"} icon={theme === "dark" ? Sun : Moon} size={18} onClick={toggleTheme} />
          <AccountMenu user={user} onLogout={onLogout} onChangePassword={onChangePassword} />
        </header>
        {section?.items.length > 1 && (
          <nav className="dm-strip" aria-label={section.label}>
            {section.items.map((item) => <NavLink key={item.href} item={item} active={item === current} />)}
          </nav>
        )}
        <main id="dm-main" className="dm-content" tabIndex={-1}>{children}</main>
      </div>

      <nav className="dm-tabbar" aria-label="Sections">
        {nav.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} to={s.items[0].href} className={s === section ? "is-active" : ""} aria-current={s === section ? "true" : undefined}>
              <Icon size={20} aria-hidden="true" />
              {s.label}
            </Link>
          );
        })}
      </nav>

      {searchOpen && <CommandMenu items={[...nav.flatMap((s) => s.items), ...actions]} onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

function AccountMenu({ user, onLogout, onChangePassword }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const root = useRef(null);
  const label = user?.name || user?.email || "Account";

  useEffect(() => {
    if (!open) return undefined;
    function close(event) {
      if (event.key === "Escape" || (event.type === "pointerdown" && !root.current?.contains(event.target))) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="dm-account" ref={root}>
      <button type="button" className="dm-avatar" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="dm-menu">
          <div className="dm-menu-user">
            <strong>{label}</strong>
            {user?.email && user.email !== label && <span>{user.email}</span>}
          </div>
          <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={15} /> View website</a>
          {onChangePassword && (
            <button type="button" onClick={() => { setOpen(false); onChangePassword(); }}>
              <KeyRound size={15} /> Change password
            </button>
          )}
          <button type="button" disabled={leaving} onClick={() => { setLeaving(true); onLogout(); }}>
            <LogOut size={15} /> {leaving ? "Logging out…" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
