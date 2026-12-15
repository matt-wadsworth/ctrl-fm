import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "sm" | "icon";
}

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-on-primary font-semibold hover:brightness-110 active:brightness-95 disabled:bg-fill disabled:text-text-faint disabled:hover:brightness-100",
  secondary: "bg-fill text-text hover:bg-fill-hover active:bg-fill disabled:text-text-faint disabled:hover:bg-fill",
  ghost: "text-text-soft hover:bg-fill hover:text-text disabled:text-text-faint disabled:hover:bg-transparent",
  danger:
    "bg-fill text-negative hover:bg-negative hover:text-bg active:brightness-95 disabled:text-text-faint disabled:hover:bg-fill",
};

/** 44 px tall with a 10 px radius, as in the plan. `sm` is for rows in Settings, `icon` for a square button holding one icon. */
export function Button({ variant = "secondary", size = "md", className = "", type = "button", ...rest }: ButtonProps) {
  const sizing = { md: "h-11 px-5 text-[15px]", sm: "h-9 px-3.5 text-[13px]", icon: "h-9 w-9" }[size];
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

const toneIcon: Record<Tone, ReactNode> = {
  info: <InfoIcon />,
  warning: <WarningIcon />,
  error: <WarningIcon />,
  success: <CheckIcon />,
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
      className={`flex gap-3 rounded-button bg-surface-raised p-3 ${className}`}
    >
      <span className={`mt-0.5 shrink-0 ${toneText[tone]}`} aria-hidden>
        {toneIcon[tone]}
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
  wide = false,
  title,
  children,
  actions,
  onClose,
}: {
  wide?: boolean;
  title: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled), [href], [tabindex='0']") ?? []);
    // Let review dialogs focus Cancel so a repeated Enter cannot approve a change.
    (panel.current?.querySelector<HTMLElement>("[data-initial-focus]") ?? focusable().at(-1))?.focus();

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
        className={`flex max-h-full w-full ${wide ? "max-w-[560px]" : "max-w-[460px]"} flex-col rounded-card bg-surface-raised p-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)] [animation:rise_180ms_ease-out]`}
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

/** A named value in a card, such as a folder and its path, with its buttons. */
export function Row({
  title,
  status,
  detail,
  value,
  actions,
}: {
  title: string;
  status?: ReactNode;
  detail?: string;
  value: string;
  actions: ReactNode;
}) {
  return (
    <div className="mt-3 flex items-center gap-4 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-text">
          {title}
          {status}
          {detail && <span className="text-[13px] font-normal text-text-faint">{detail}</span>}
        </p>
        <p className="selectable mt-0.5 truncate font-mono text-[12px] text-text-soft" title={value}>
          {value}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </div>
  );
}

/** Something the user can do, in a card: what it is, what it does, and its button. */
export function Action({ title, body, button }: { title: ReactNode; body: string; button: ReactNode }) {
  return (
    <div className="mt-3 flex items-center gap-4 border-t border-line pt-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-text">{title}</p>
        <p className="mt-0.5 text-[13px] text-text-soft">{body}</p>
      </div>
      {button}
    </div>
  );
}

/** A native drop-down styled like a small secondary button, so the system handles keyboard and screen readers. */
export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string; lang?: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-9 cursor-pointer appearance-none rounded-button bg-fill pl-3.5 pr-9 text-[13px] font-medium text-text transition-colors duration-150 hover:bg-fill-hover"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang} className="bg-surface-raised text-text">
            {option.label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-soft"
        width="10"
        height="10"
        viewBox="0 0 10 10"
        fill="none"
        aria-hidden
      >
        <path d="m2 3.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function OpenButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="icon" variant="ghost" aria-label={label} title={label} onClick={onClick}>
      <FolderIcon />
    </Button>
  );
}

export function Badge({ children, className, dot }: { children: string; className: string; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${className}`}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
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

// Icons are filled shapes drawn on the 18 px grid they render at, with straight
// edges on whole pixels so they stay sharp. Details are cut out of the shape, so
// they take the colour of whatever sits behind.
const icon = { width: 18, height: 18, viewBox: "0 0 18 18", fill: "currentColor", fillRule: "evenodd", clipRule: "evenodd", className: "shrink-0" } as const;

export function CheckIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M9 1a8 8 0 1 0 0 16A8 8 0 0 0 9 1ZM5.17 9.83l2.81 2.82 4.88-5.55a.75.75 0 0 0-1.12-1l-3.82 4.35-1.69-1.68a.75.75 0 0 0-1.06 1.06Z" />
    </svg>
  );
}

export function WarningIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M8.2 3.4Q9 2 9.8 3.4l6.4 11.2Q17 16 15.4 16H2.6Q1 16 1.8 14.6L8.2 3.4ZM9 7a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V8a1 1 0 0 1 1-1ZM9 12.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    </svg>
  );
}

export function InfoIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M9 1a8 8 0 1 0 0 16A8 8 0 0 0 9 1ZM9 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2ZM9 8a1 1 0 0 1 1 1v3a1 1 0 0 1-2 0V9a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function FolderIcon() {
  return (
    <svg {...icon} aria-hidden>
      <path d="M3.5 3A1.5 1.5 0 0 0 2 4.5v9A1.5 1.5 0 0 0 3.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 14.5 5H9.4L8.1 3.5A1.5 1.5 0 0 0 7 3H3.5Z" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
