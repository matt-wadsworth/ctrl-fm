import logo from "../assets/home/logo.webp";
import { useI18n } from "../i18n";

export type Tab = "home" | "changelog" | "extras" | "settings";

const tabs: Tab[] = ["home", "changelog", "extras", "settings"];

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
  appUpdate,
  onAppUpdate,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  mac: boolean;
  tabsDisabled: boolean;
  maximised: boolean;
  onMinimise: () => void;
  onToggleMaximise: () => void;
  onClose: () => void;
  /** The version on offer, when a newer app is available. */
  appUpdate: string | null;
  onAppUpdate: () => void;
}) {
  const { t } = useI18n();
  return (
    <header className="relative z-30 shrink-0 bg-bg-dark">
      <div data-tauri-drag-region className={`flex h-12 items-stretch ${mac ? "pl-[84px]" : "pl-4"}`}>
        <div data-tauri-drag-region className="flex items-center gap-2.5 pr-6">
          <img src={logo} alt="" width={20} height={20} className="pointer-events-none" draggable={false} />
          {/* Near the minimum width there is no room for the name beside the update button, so the logo stands alone. */}
          <span
            data-tauri-drag-region
            className={`whitespace-nowrap text-[13px] font-semibold text-text ${appUpdate ? "max-[900px]:sr-only" : ""}`}
          >
            CTRL Companion
          </span>
        </div>

        <nav className="flex items-stretch" aria-label={t.nav.sections}>
          {tabs.map((id) => {
            const active = id === tab;
            return (
              <button
                key={id}
                type="button"
                disabled={tabsDisabled}
                aria-current={active ? "page" : undefined}
                onClick={() => onTab(id)}
                className={`relative whitespace-nowrap px-3.5 text-[13px] font-medium transition-colors duration-150 disabled:text-text-faint ${
                  active ? "text-text" : "text-text-faint hover:text-text"
                }`}
              >
                {t.nav[id]}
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

        {appUpdate && (
          <div data-tauri-drag-region className={`flex items-center ${mac ? "pr-3" : "pr-2"}`}>
            <button
              type="button"
              disabled={tabsDisabled}
              title={t.home.appUpdate(appUpdate)}
              onClick={onAppUpdate}
              className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary/15 pl-2 pr-3 text-[12px] font-medium text-primary transition-colors duration-150 hover:bg-primary/25 disabled:bg-fill disabled:text-text-faint"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                <path d="M7 2.5v7M4 6.5l3 3 3-3M3 11.5h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t.common.updateTheApp}
              <span className="sr-only">, {t.home.appUpdate(appUpdate)}</span>
            </button>
          </div>
        )}

        {!mac && (
          <div className="flex items-stretch">
            <button
              type="button"
              aria-label={t.nav.minimise}
              onClick={onMinimise}
              className="flex w-12 items-center justify-center text-text-soft transition-colors hover:bg-fill hover:text-text"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                <path d="M1.5 6h9" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={maximised ? t.nav.restore : t.nav.maximise}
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
              aria-label={t.nav.close}
              disabled={tabsDisabled}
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
