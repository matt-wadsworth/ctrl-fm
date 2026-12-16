import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import de from "./de";
import en, { type Strings } from "./en";
import es from "./es";
import fr from "./fr";
import it from "./it";
import pt from "./pt";
import tr from "./tr";

export type { Strings };

interface LocaleInfo {
  /** The language's own name, shown in the language menu. */
  name: string;
  /** BCP 47 tag for the `lang` attribute and number and date formatting. */
  lang: string;
  strings: Strings;
}

// The same languages as the website. To add one, copy en.ts, translate it and list it here.
export const locales = {
  en: { name: "English", lang: "en-GB", strings: en },
  es: { name: "Español", lang: "es", strings: es },
  fr: { name: "Français", lang: "fr", strings: fr },
  de: { name: "Deutsch", lang: "de", strings: de },
  it: { name: "Italiano", lang: "it", strings: it },
  pt: { name: "Português", lang: "pt-BR", strings: pt },
  tr: { name: "Türkçe", lang: "tr", strings: tr },
} satisfies Record<string, LocaleInfo>;

export type Locale = keyof typeof locales;

export const localeCodes = Object.keys(locales) as Locale[];

const STORAGE_KEY = "ctrl.language";

function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && value in locales;
}

/** The language picked in Settings, or else the first system language the app has, or else English. */
function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage can be unavailable. The system language still applies.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = tag.toLowerCase().split("-")[0];
    if (isLocale(code)) return code;
  }
  return "en";
}

interface I18n {
  locale: Locale;
  /** BCP 47 tag for formatting numbers and dates. */
  lang: string;
  t: Strings;
  setLocale: (locale: Locale) => void;
  /** Shows an engine message in the app's language when it is one the app knows. */
  engine: (message: string) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies until the app closes.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locales[locale].lang;
  }, [locale]);

  const value = useMemo<I18n>(() => {
    const t = locales[locale].strings;
    return { locale, lang: locales[locale].lang, t, setLocale, engine: (message) => localiseEngine(message, t) };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n needs an I18nProvider");
  return context;
}

// The engine writes its messages in English, from the templates in
// core/src/error.rs. Each pattern below matches one of
// them, so the app can show it in the chosen language. Keep them in step.
const engineMessages: Array<[RegExp, (t: Strings["engine"], match: string[], all: Strings) => string]> = [
  [/^The installation plan changed\. Review the updated details and try again\.$/, (_, _m, all) => all.preview.changed],
  [/^Free at least (\d+) MB on the drive containing (.+) and try again\.$/s, (_, m, all) => all.tools.space(m[1], m[2])],
  [/^Could not launch Football Manager 27\. Open Steam and try again\.$/, (_, _m, all) => all.tools.launchFailed],
  [/^Another task is still running\. Wait for it to finish\.$/, (_, _m, all) => all.tools.busy],
  [/^Could not reach the release server \((.*)\)\. Check your connection and try again\.$/s, (t, m) => t.network(m[1])],
  [/^The release manifest failed its signature check \((.*)\)\. Nothing was changed\. Try again later\.$/s, (t, m) => t.signature(m[1])],
  [/^The release manifest is not valid \((.*)\)\. Nothing was changed\. Try again later\.$/s, (t, m) => t.manifest(m[1])],
  [/^(.+) did not match its expected checksum\. Nothing was changed\. Try again\.$/s, (t, m) => t.hashMismatch(m[1])],
  [/^Football Manager 27 is running\. Close the game and try again\.$/, (t) => t.gameRunning],
  [/^CTRL Companion cannot write to (.+)\. (Game Pass keeps this folder locked.*)$/s, (t, m) => t.notWritable(m[1], t.hintGamePass)],
  [/^CTRL Companion cannot write to (.+)\. (Restart CTRL Companion as administrator.*)$/s, (t, m) => t.notWritable(m[1], t.hintAdmin)],
  [/^CTRL Companion cannot write to (.+)\. (Open System Settings.*)$/s, (t, m) => t.notWritable(m[1], t.hintMac)],
  [/^CTRL Companion cannot write to (.+)\. (Windows Security is blocking it.*)$/s, (t, m) => t.notWritable(m[1], t.hintDefender)],
  [/^CTRL Companion cannot write to (.+)\. (Antivirus or ransomware protection.*)$/s, (t, m) => t.notWritable(m[1], t.hintFolder)],
  [/^(\d+) game file\(s\) do not match a supported game build\./, (t, m) => t.blocked(Number(m[1]))],
  [/^(\d+) game file\(s\) are missing\./, (t, m) => t.missingGameFiles(Number(m[1]))],
  [/^Cancelled\. Nothing was changed\.$/, (t) => t.cancelled],
  [/^Football Manager 27 was not found\. Choose the game folder in Settings\.$/, (t) => t.noGame],
  [/^The Football Manager 27 user folder was not found\. Choose it in Settings\.$/, (t) => t.noUserDir],
  [/^This release needs CTRL Companion (\S+) or newer\. You have (\S+)\. Update the app first\.$/, (t, m) => t.appTooOld(m[1], m[2])],
  [
    /^Football Manager 27 is on (\S+), and this release needs (.+) or newer\. Nothing was changed\. Update the game, then try again\.$/,
    (t, m, all) => t.gameTooOld(m[1], all.common.or(m[2].split(" or "))),
  ],
  [/^This release has no bundles for (.+) yet\.$/, (t, m) => t.platformNotReleased(m[1])],
  [/^No release information is loaded yet\. Check your connection and try again\.$/, (t) => t.noRelease],
];

function localiseEngine(message: string, t: Strings): string {
  if (t === en) return message;
  for (const [pattern, render] of engineMessages) {
    const match = pattern.exec(message);
    if (match) return render(t.engine, match, t);
  }
  return message;
}
