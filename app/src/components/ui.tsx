import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "sm";
}

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-on-primary font-semibold hover:brightness-110 active:brightness-95 disabled:bg-fill disabled:text-text-faint disabled:hover:brightness-100",
  secondary: "bg-fill text-text hover:bg-fill-hover active:bg-fill disabled:text-text-faint disabled:hover:bg-fill",
  ghost: "text-text-soft hover:bg-fill hover:text-text disabled:text-text-faint disabled:hover:bg-transparent",
  danger:
    "bg-fill text-negative hover:bg-negative hover:text-bg active:brightness-95 disabled:text-text-faint disabled:hover:bg-fill",
};

/** 44 px tall with a 10 px radius, as in the plan. `sm` is for rows in Settings. */
export function Button({ variant = "secondary", size = "md", className = "", type = "button", ...rest }: ButtonProps) {
  const sizing = size === "md" ? "h-11 px-5 text-[15px]" : "h-9 px-3.5 text-[13px]";
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-button font-medium transition-[background-color,color,filter] duration-150 ${sizing} ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-card bg-surface p-5 ${className}`}>{children}</section>;
}

type Tone = "info" | "warning" | "error" | "success";

const tones: Record<Tone, { bar: string; icon: ReactNode }> = {
  info: { bar: "bg-text-faint", icon: <InfoIcon /> },
  warning: { bar: "bg-warning", icon: <WarningIcon /> },
  error: { bar: "bg-negative", icon: <WarningIcon /> },
  success: { bar: "bg-positive", icon: <CheckIcon /> },
};

const toneText: Record<Tone, string> = {
  info: "text-text-soft",
  warning: "text-warning",
  error: "text-negative",
  success: "text-positive",
};

/** A message with its next step. Errors and warnings are announced to screen readers. */
export function Notice({
  tone = "info",
  title,
  children,
  actions,
  className = "",
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      className={`relative flex gap-3 overflow-hidden rounded-button bg-surface-raised py-3 pl-4 pr-3 ${className}`}
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${tones[tone].bar}`} aria-hidden />
      <span className={`mt-0.5 shrink-0 ${toneText[tone]}`} aria-hidden>
        {tones[tone].icon}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-text">{title}</p>}
        {children && <div className="text-[13px] text-text-soft">{children}</div>}
        {actions && <div className="mt-2.5 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** A modal dialog. Escape and the backdrop cancel it; focus starts inside. */
export function Dialog({
  title,
  children,
  actions,
  onClose,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled), [href], [tabindex='0']") ?? []);
    // Focus the last button: the safe choice sits first, the action last.
    focusable().at(-1)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "Tab") {
        const items = focusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-bg-dark/80 p-6 [animation:fade_150ms_ease-out]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="flex max-h-full w-full max-w-[460px] flex-col rounded-card bg-surface-raised p-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)] [animation:rise_180ms_ease-out]"
      >
        <h2 id="dialog-title" className="text-[19px] font-semibold leading-snug text-text">
          {title}
        </h2>
        <div className="scroll-area mt-3 min-h-0 space-y-3 text-text-soft">{children}</div>
        <div className="mt-6 flex justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}

/** A list of file names, for dialogs that need to say exactly which files. */
export function FileList({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <ul className="scroll-area selectable max-h-32 rounded-button bg-bg p-3 font-mono text-[12px] leading-relaxed text-text-soft">
      {names.map((name) => (
        <li key={name} className="break-all">
          {name}
        </li>
      ))}
    </ul>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Icons share one grid and one stroke weight so they read as a set.
const icon = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function CheckIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function WarningIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M12 4 2.8 19.5h18.4L12 4Z" />
      <path d="M12 10v4.5M12 17.2v.1" />
    </svg>
  );
}

export function InfoIcon() {
  return (
    <svg {...icon} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </svg>
  );
}

export function FolderIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5Z" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
