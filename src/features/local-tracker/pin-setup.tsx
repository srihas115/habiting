import { IconBackspace } from "@tabler/icons-react";
import { useRef, useState, type RefObject } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import type { HiddenDecoyMode } from "./model";
import { createPinHash, verifyPinHash } from "./pin";
import styles from "./tracker.module.css";

function PinPadBody({
  prompt,
  note,
  digits,
  error,
  shakeKey,
  busy,
  inputRef,
  onEnter,
}: {
  prompt: string;
  note?: string;
  digits: string;
  error: string;
  shakeKey: number;
  busy: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onEnter: (value: string) => void;
}) {
  return (
    <div
      className={styles.pinSetup}
      onKeyDown={(event) => {
        if (
          event.target === inputRef.current ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey
        )
          return;
        if (/^\d$/.test(event.key) || event.key === "Backspace") {
          event.preventDefault();
          onEnter(
            event.key === "Backspace"
              ? digits.slice(0, -1)
              : digits + event.key,
          );
        }
      }}
    >
      <div aria-live="polite">{prompt}</div>
      {note && <span>{note}</span>}
      <div
        key={shakeKey}
        className={
          error ? `${styles.pinDots} ${styles.pinShake}` : styles.pinDots
        }
        data-error={error ? "true" : undefined}
      >
        <input
          ref={inputRef}
          type="password"
          aria-label={prompt}
          inputMode="none"
          autoComplete="off"
          autoFocus
          readOnly={busy}
          value={digits}
          onChange={(e) => onEnter(e.target.value)}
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
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={busy}
            aria-label={digit}
            onClick={() => onEnter(digits + digit)}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          aria-label="Delete last digit"
          disabled={busy || !digits}
          onClick={() => onEnter(digits.slice(0, -1))}
        >
          <IconBackspace aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function PinUnlockDialog({
  title,
  prompt,
  pinHash,
  decoyMode = "off",
  decoyPinHash,
  pending,
  onUnlock,
  onUnlockDecoy,
  onClose,
}: {
  title: string;
  prompt: string;
  pinHash: string;
  decoyMode?: HiddenDecoyMode;
  decoyPinHash?: string | null;
  pending: boolean;
  onUnlock: () => void;
  onUnlockDecoy?: () => void;
  onClose: () => void;
}) {
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = pending || checking;

  async function enter(value: string) {
    if (busy) return;
    const next = value.replace(/\D/g, "").slice(0, 4);
    setDigits(next);
    setError("");
    if (next.length < 4) return;
    setDigits("");
    setChecking(true);
    try {
      const ok = await verifyPinHash(next, pinHash);
      if (!input.current) return;
      if (ok) {
        onUnlock();
        return;
      }
      if (onUnlockDecoy) {
        if (decoyMode === "any-wrong") {
          onUnlockDecoy();
          return;
        }
        if (decoyMode === "specific" && decoyPinHash) {
          const isDecoy = await verifyPinHash(next, decoyPinHash);
          if (!input.current) return;
          if (isDecoy) {
            onUnlockDecoy();
            return;
          }
        }
      }
      setError("Incorrect PIN. Try again.");
      setShakeKey((k) => k + 1);
    } finally {
      setChecking(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title={title}
      onClose={onClose}
      actions={
        <button type="button" className={styles.button} onClick={onClose}>
          Cancel
        </button>
      }
    >
      <PinPadBody
        prompt={prompt}
        digits={digits}
        error={error}
        shakeKey={shakeKey}
        busy={busy}
        inputRef={input}
        onEnter={(value) => void enter(value)}
      />
    </ConfirmDialog>
  );
}

export function PinSetup({
  mode,
  hidden,
  pinHash,
  titleOverride,
  disallowHash,
  disallowMessage = "Choose a different PIN.",
  pending,
  onSetPin,
  onClose,
}: {
  mode: "set" | "change" | "remove";
  hidden: boolean;
  pinHash?: string;
  titleOverride?: string;
  disallowHash?: string;
  disallowMessage?: string;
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
  const [shakeKey, setShakeKey] = useState(0);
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
      if (disallowHash && (await verifyPinHash(next, disallowHash))) {
        setError(disallowMessage);
        setShakeKey((k) => k + 1);
        return;
      }
      setFirst(next);
      setStep("confirm");
      return;
    }
    if (step === "confirm" && next !== first) {
      setFirst("");
      setStep("new");
      setError("PINs didn’t match. Try again.");
      setShakeKey((k) => k + 1);
      return;
    }
    setSaving(true);
    try {
      if (step === "current") {
        if (!pinHash || !(await verifyPinHash(next, pinHash))) {
          setError("Incorrect PIN. Try again.");
          setShakeKey((k) => k + 1);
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
      title={titleOverride ?? (hidden ? "Hidden items PIN" : "App PIN")}
      onClose={onClose}
      actions={
        <button type="button" className={styles.button} onClick={onClose}>
          Cancel
        </button>
      }
    >
      <PinPadBody
        prompt={prompt}
        note={
          mode === "remove"
            ? "Entering the correct PIN removes this lock."
            : undefined
        }
        digits={digits}
        error={error}
        shakeKey={shakeKey}
        busy={busy}
        inputRef={input}
        onEnter={(value) => void enter(value)}
      />
    </ConfirmDialog>
  );
}
