import { IconBackspace } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import { createPinHash, verifyPinHash } from "./pin";
import styles from "./tracker.module.css";

export function PinSetup({
  mode,
  hidden,
  pinHash,
  pending,
  onSetPin,
  onClose,
}: {
  mode: "set" | "change" | "remove";
  hidden: boolean;
  pinHash?: string;
  pending: boolean;
  onSetPin: (hash: string | null) => Promise<boolean>;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"current" | "new" | "confirm">(
    mode === "set" ? "new" : "current",
  );
  const [digits, setDigits] = useState("");
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = pending || saving;
  const prompt =
    step === "current"
      ? "Enter your current PIN"
      : step === "confirm"
        ? "Confirm your new PIN"
        : "Enter a new 4-digit PIN";
  async function enter(value: string) {
    if (busy) return;
    const next = value.replace(/\D/g, "").slice(0, 4);
    setDigits(next);
    setError("");
    if (next.length < 4) return;
    setDigits("");
    if (step === "new") {
      setFirst(next);
      setStep("confirm");
      return;
    }
    if (step === "confirm" && next !== first) {
      setFirst("");
      setStep("new");
      setError("PINs didn’t match. Try again.");
      return;
    }
    setSaving(true);
    try {
      if (step === "current") {
        if (!pinHash || !(await verifyPinHash(next, pinHash))) {
          setError("Incorrect PIN. Try again.");
          return;
        }
        if (mode === "change") {
          setStep("new");
          return;
        }
      }
      const hash = mode === "remove" ? null : await createPinHash(next);
      if (!input.current) return;
      if (await onSetPin(hash)) onClose();
      else setError("Couldn’t save the change. Try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <ConfirmDialog
      open
      title={hidden ? "Hidden items PIN" : "App PIN"}
      onClose={onClose}
      actions={
        <button type="button" className={styles.button} onClick={onClose}>
          Cancel
        </button>
      }
    >
      <div
        className={styles.pinSetup}
        onKeyDown={(event) => {
          if (
            event.target === input.current ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey
          )
            return;
          if (/^\d$/.test(event.key) || event.key === "Backspace") {
            event.preventDefault();
            void enter(
              event.key === "Backspace"
                ? digits.slice(0, -1)
                : digits + event.key,
            );
          }
        }}
      >
        <div aria-live="polite">{prompt}</div>
        {mode === "remove" && (
          <span>Entering the correct PIN removes this lock.</span>
        )}
        <div className={styles.pinDots}>
          <input
            ref={input}
            type="password"
            aria-label={prompt}
            inputMode="none"
            autoComplete="off"
            autoFocus
            readOnly={busy}
            value={digits}
            onChange={(e) => void enter(e.target.value)}
          />
          {[0, 1, 2, 3].map((i) => (
            <i aria-hidden="true" key={i} data-filled={digits.length > i} />
          ))}
        </div>
        {error && (
          <span role="alert" className={styles.error}>
            {error}
          </span>
        )}
        <div className={styles.pinKeys}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map(
            (digit, i) => (
              <button
                key={digit}
                type="button"
                disabled={busy}
                aria-label={digit}
                onClick={() => void enter(digits + digit)}
              >
                {digit}
                <small aria-hidden="true">
                  {
                    [
                      "",
                      "ABC",
                      "DEF",
                      "GHI",
                      "JKL",
                      "MNO",
                      "PQRS",
                      "TUV",
                      "WXYZ",
                      "",
                    ][i]
                  }
                </small>
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="Delete last digit"
            disabled={busy || !digits}
            onClick={() => void enter(digits.slice(0, -1))}
          >
            <IconBackspace aria-hidden="true" />
          </button>
        </div>
      </div>
    </ConfirmDialog>
  );
}
