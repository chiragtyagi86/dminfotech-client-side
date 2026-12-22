import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./basic";

/**
 * Native <dialog>, so focus trapping and Esc come from the browser.
 * Render it only while open. variant="drawer" slides in from the right.
 * Clicking the backdrop closes it, except for forms, where that would lose input.
 */
export function Modal({ title, description, size = "md", variant = "modal", onClose, footer, onSubmit, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  const Body = onSubmit ? "form" : "div";

  return (
    <dialog
      ref={ref}
      className={`dm-dialog is-${variant} is-${size}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Cancelling a file picker also fires "cancel", and it bubbles up to here.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget && !e.currentTarget.open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !onSubmit) onClose();
      }}
    >
      <Body className="dm-dialog-inner" onSubmit={onSubmit}>
        <header>
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </header>
        <div className="dm-dialog-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </Body>
    </dialog>
  );
}
