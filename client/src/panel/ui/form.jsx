import { useRef } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "./basic";

export const Input = ({ className = "", ...props }) => <input className={`dm-input ${className}`} {...props} />;
export const Textarea = ({ className = "", ...props }) => <textarea className={`dm-input ${className}`} {...props} />;

export function Select({ options, placeholder, className = "", ...props }) {
  return (
    <select className={`dm-input ${className}`} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((item) => {
        const [value, text] = Array.isArray(item) ? item : [item, item];
        return <option key={value} value={value}>{text}</option>;
      })}
    </select>
  );
}

/** Label wrapper. Use group for content with several controls, where a <label> would be wrong. */
export function Field({ label, hint, required, full, group, invalid, children }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag
      className={["dm-field", full && "is-full", invalid && "is-invalid"].filter(Boolean).join(" ")}
      {...(group ? { role: "group", "aria-label": label } : {})}
    >
      <span className="dm-label">
        {label}
        {required && <b aria-hidden="true"> *</b>}
        {hint && <small>{hint}</small>}
      </span>
      {children}
    </Tag>
  );
}

/** Text input or textarea with its label. onChange receives the value, not the event. */
export function TextField({ label, hint, full, invalid, multiline, onChange, value, children, ...props }) {
  const Control = multiline ? Textarea : Input;
  return (
    <Field label={label} hint={hint} full={full || multiline} invalid={invalid} required={props.required}>
      <Control value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
      {children}
    </Field>
  );
}

export function SelectField({ label, hint, full, onChange, ...props }) {
  return (
    <Field label={label} hint={hint} full={full} required={props.required}>
      <Select onChange={(e) => onChange(e.target.value)} {...props} />
    </Field>
  );
}

export const FormGrid = ({ children, columns = 2 }) => <div className={`dm-grid is-${columns}`}>{children}</div>;

export function Switch({ checked, onChange, label }) {
  return (
    <label className="dm-switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}

/** File picker with optional image preview. onFile receives the chosen File. */
export function FileInput({ onFile, accept, preview, fileName, busy, onClear, label = "Choose file", required }) {
  const input = useRef(null);
  return (
    <div className="dm-file">
      {preview && <img src={preview} alt="Preview" />}
      <div className="dm-row">
        <Button size="sm" icon={Upload} disabled={busy} onClick={() => input.current.click()}>
          {busy ? "Uploading…" : label}
        </Button>
        {onClear && <Button size="sm" variant="ghost" icon={X} onClick={onClear}>Remove</Button>}
        {fileName && <span className="dm-muted">{fileName}</span>}
      </div>
      <input
        ref={input}
        type="file"
        className="dm-sr"
        tabIndex={-1}
        aria-label={label}
        accept={accept}
        required={required}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          // Clearing lets the same file be picked again, but a required input must keep its value.
          if (!required) e.target.value = "";
        }}
      />
    </div>
  );
}

export function Swatches({ colors, value, onChange }) {
  return (
    <div className="dm-swatches">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          style={{ background: color }}
          aria-label={`Colour ${color}`}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  );
}

function counterTone(length, max) {
  if (length <= max) return "";
  return length <= max + (max > 100 ? 20 : 10) ? "is-warn" : "is-over";
}

/** SEO title and description inputs with length counters and a search preview. */
export function SeoFields({ title, description, onTitle, onDescription, url, fallbackTitle, fallbackDescription }) {
  return (
    <>
      <TextField label="SEO title" hint="50–60 characters" value={title} onChange={onTitle} full>
        <small className={`dm-count ${counterTone((title || "").length, 60)}`}>{(title || "").length} / 60</small>
      </TextField>
      <TextField label="SEO description" hint="120–160 characters" multiline rows={3} value={description} onChange={onDescription}>
        <small className={`dm-count ${counterTone((description || "").length, 160)}`}>{(description || "").length} / 160</small>
      </TextField>
      <SearchPreview title={title || fallbackTitle} description={description || fallbackDescription} url={url} />
    </>
  );
}

export function SearchPreview({ title, url, description }) {
  return (
    <div className="dm-serp">
      <small>Search preview</small>
      <strong>{title || "Page title"}</strong>
      <span>{url}</span>
      <p>{description || "The meta description will appear here."}</p>
    </div>
  );
}

export function SubmitButton({ saving, disabled, label, ...props }) {
  return (
    <Button variant="primary" type="submit" disabled={saving || disabled} {...props}>
      {saving ? "Saving…" : label}
    </Button>
  );
}

/** Sticky footer for editors that save in place. */
export function SaveBar({ saving, onSave, label = "Save changes", status, disabled }) {
  return (
    <div className="dm-savebar">
      {status && <span className="dm-muted" role="status">{status}</span>}
      <SubmitButton type="button" saving={saving} disabled={disabled} onClick={onSave} label={label} />
    </div>
  );
}
