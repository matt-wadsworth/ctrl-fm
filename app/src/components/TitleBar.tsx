import logo from "../assets/home/logo.webp";

export type Tab = "home" | "changelog" | "extras" | "settings";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "home", label: "Home" },
  { id: "changelog", label: "Changelog" },
  { id: "extras", label: "Extras" },
  { id: "settings", label: "Settings" },
];

/**
 * The window's own header: logo and name, tabs, then window buttons. The
 * whole bar drags the window except where there is a control, and a double
 * click on it maximises.
 *
 * On macOS the native traffic lights sit over the left edge (the window uses
 * an overlay title bar there), so the logo moves right and the app draws no
 * window buttons of its own.
 */
export function TitleBar({
  tab,
  onTab,
  mac,
  tabsDisabled,
  maximised,
  onMinimise,
  onToggleMaximise,
  onClose,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  mac: boolean;
  tabsDisabled: boolean;
  maximised: boolean;
  onMinimise: () => void;
  onToggleMaximise: () => void;
  onClose: () => void;
}) {
  return (
    <header className="relative z-30 shrink-0 bg-bg-dark">
      <div data-tauri-drag-region className={`flex h-12 items-stretch ${mac ? "pl-[84px]" : "pl-4"}`}>
        <div data-tauri-drag-region className="flex items-center gap-2.5 pr-6">
          <img src={logo} alt="" width={20} height={20} className="pointer-events-none" draggable={false} />
          <span data-tauri-drag-region className="text-[13px] font-semibold text-text">
            CTRL Companion
          </span>
        </div>

        <nav className="flex items-stretch" aria-label="Sections">
          {tabs.map(({ id, label }) => {
            const active = id === tab;
            return (
              <button
                key={id}
                type="button"
                disabled={tabsDisabled}
                aria-current={active ? "page" : undefined}
                onClick={() => onTab(id)}
                className={`relative px-3.5 text-[13px] font-medium transition-colors duration-150 disabled:text-text-faint ${
                  active ? "text-text" : "text-text-faint hover:text-text"
                }`}
              >
                {label}
                <span
                  aria-hidden
                  className={`absolute inset-x-3.5 bottom-0 h-0.5 bg-primary transition-opacity duration-150 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div data-tauri-drag-region className="flex-1" />

        {!mac && (
          <div className="flex items-stretch">
            <button
              type="button"
              aria-label="Minimise"
              onClick={onMinimise}
              className="flex w-12 items-center justify-center text-text-soft transition-colors hover:bg-fill hover:text-text"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                <path d="M1.5 6h9" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={maximised ? "Restore" : "Maximise"}
              onClick={onToggleMaximise}
              className="flex w-12 items-center justify-center text-text-soft transition-colors hover:bg-fill hover:text-text"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                {maximised ? (
                  <path d="M3.5 3.5v-2h7v7h-2M1.5 3.5h7v7h-7z" stroke="currentColor" strokeWidth="1.2" />
                ) : (
                  <path d="M1.5 1.5h9v9h-9z" stroke="currentColor" strokeWidth="1.2" />
                )}
              </svg>
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex w-12 items-center justify-center text-text-soft transition-colors hover:bg-negative hover:text-bg"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                <path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
