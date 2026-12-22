import { Link } from "react-router-dom";
import { ArrowLeft, CircleAlert, Info } from "lucide-react";

function buttonClass(variant, size, className) {
  return ["dm-btn", `is-${variant}`, size === "sm" && "is-sm", className].filter(Boolean).join(" ");
}

export function Button({ variant = "secondary", size, icon: Icon, className, children, type = "button", ...props }) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...props}>
      {Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Link styled as a button. Use `to` for app routes and `href` for files. */
export function ButtonLink({ variant = "secondary", size, icon: Icon, className, children, to, ...props }) {
  const content = (
    <>
      {Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />}
      {children}
    </>
  );
  const cls = buttonClass(variant, size, className);
  return to ? <Link to={to} className={cls} {...props}>{content}</Link> : <a className={cls} {...props}>{content}</a>;
}

export function IconButton({ label, icon, size = 16, className = "", ...props }) {
  const Icon = icon;
  return (
    <button type="button" className={`dm-icon-btn ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={size} aria-hidden="true" />
    </button>
  );
}

/** Gradient page header. figures: [{ label, value, to? }]. Pages with a back link get the slim version. */
export function PageHeader({ title, description, back, badge, actions, figures, loading, slim = Boolean(back) }) {
  return (
    <header className={`dm-hero ${slim ? "is-slim" : ""}`}>
      <div className="dm-hero-top">
        <div>
          {back && (
            <Link to={back.to} className="dm-back">
              <ArrowLeft size={14} aria-hidden="true" /> {back.label}
            </Link>
          )}
          <h1>
            {title} {badge && <code className="dm-code">{badge}</code>}
          </h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="dm-row">{actions}</div>}
      </div>
      {figures && (
        <dl className="dm-figures">
          {figures.map(({ label, value, to }) => (
            <div key={label}>
              <dt>{to ? <Link to={to}>{label}</Link> : label}</dt>
              <dd>{loading ? <span className="dm-skel" /> : value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

export function Card({ title, description, actions, flush = false, className = "", children }) {
  return (
    <section className={`dm-card ${className}`}>
      {(title || actions) && (
        <div className="dm-card-head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="dm-row">{actions}</div>}
        </div>
      )}
      <div className={flush ? undefined : "dm-card-body"}>{children}</div>
    </section>
  );
}

export function Notice({ tone = "info", title, children }) {
  const Icon = tone === "info" ? Info : CircleAlert;
  return (
    <div className={`dm-notice is-${tone}`} role={tone === "error" ? "alert" : undefined}>
      <Icon size={17} aria-hidden="true" />
      <div>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="dm-empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function PanelLoading({ full = false }) {
  return (
    <div className={`dm-loading ${full ? "is-full" : ""}`} role="status">
      <span className="dm-spinner" aria-hidden="true" />
      <span className="dm-sr">Loading…</span>
    </div>
  );
}

export function Progress({ value }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="dm-progress">
      <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <small>{pct}%</small>
    </div>
  );
}
