import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { FeedbackContext } from "./context";
import { Button, Field, Modal, Textarea } from "./ui";

export default function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(0);
  const region = useRef(null);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (tone, message) => {
      const id = ++nextId.current;
      setToasts((list) => [...list.slice(-2), { id, tone, message }]);
      setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4000);
    },
    [dismiss]
  );

  // Open modals sit in the browser's top layer. Re-showing the popover puts toasts above them.
  useEffect(() => {
    const el = region.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);

  const api = useMemo(
    () => ({
      toast: {
        success: (message) => push("success", message),
        error: (message) => push("error", message),
      },
      confirm: (options) => new Promise((resolve) => setDialog({ kind: "confirm", resolve, ...options })),
      prompt: (options) => new Promise((resolve) => setDialog({ kind: "prompt", resolve, ...options })),
    }),
    [push]
  );

  function settle(result) {
    dialog.resolve(result);
    setDialog(null);
  }

  return (
    <FeedbackContext.Provider value={api}>
      {children}
      {dialog?.kind === "confirm" && <ConfirmDialog dialog={dialog} onSettle={settle} />}
      {dialog?.kind === "prompt" && <PromptDialog dialog={dialog} onSettle={settle} />}
      <div ref={region} popover="manual" className="dm-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`dm-toast is-${t.tone}`}>
            {t.tone === "error" ? <CircleAlert size={17} /> : <CircleCheck size={17} />}
            <span>{t.message}</span>
            <button type="button" className="dm-icon-btn is-small" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

// Separate components on purpose: reading dialog.* inline above makes the React Compiler
// evaluate those fields while dialog is still null.
function ConfirmDialog({ dialog, onSettle }) {
  return (
    <Modal
      title={dialog.title}
      size="sm"
      onClose={() => onSettle(false)}
      footer={
        <>
          <Button onClick={() => onSettle(false)}>Cancel</Button>
          <Button variant={dialog.danger ? "danger" : "primary"} onClick={() => onSettle(true)}>
            {dialog.confirmLabel || "Confirm"}
          </Button>
        </>
      }
    >
      <p className="dm-text">{dialog.body}</p>
    </Modal>
  );
}

function PromptDialog({ dialog, onSettle }) {
  const [value, setValue] = useState("");
  return (
    <Modal
      title={dialog.title}
      size="sm"
      onClose={() => onSettle(null)}
      footer={
        <>
          <Button onClick={() => onSettle(null)}>Cancel</Button>
          <Button variant={dialog.danger ? "danger" : "primary"} onClick={() => onSettle(value)}>
            {dialog.confirmLabel || "Submit"}
          </Button>
        </>
      }
    >
      {dialog.body && <p className="dm-text">{dialog.body}</p>}
      <Field label={dialog.label} hint="Optional">
        <Textarea data-autofocus rows={3} value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
    </Modal>
  );
}
