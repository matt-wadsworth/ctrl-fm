import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("de");

const de: Strings = {
  update: {
    title: "CTRL Companion aktualisieren",
    restart: "CTRL Companion startet nach dem Update automatisch neu.",
    notes: "Was ist neu?",
    later: "Später",
    now: "Jetzt aktualisieren",
  },
  preview: {
    title: "Änderungen prüfen",
    download: "Downloadgröße",
    space: "Geschätzter Zusatzbedarf",
    show: "Dateien anzeigen",
    hide: "Dateien ausblenden",
    replace: "Zu ersetzende Spieldateien",
    backups: "Neue Sicherungen",
    backup: "Vorher sichern",
    unknown: "Unbekannt",
    installSkin: "Skin-Ordner für CTRL 27 installieren",
    updateSkin: "Skin-Ordner für CTRL 27 aktualisieren",
    repairSkin: "Skin-Ordner für CTRL 27 reparieren",
    changed: "Der Installationsplan hat sich geändert. Prüfe die neuen Details und versuche es erneut.",
  },
  tools: {
    play: "Football Manager 27 spielen",
    launching: "Steam startet…",
    copy: "Diagnose kopieren",
    copied: "Diagnose kopiert",
    copyManually: "Bericht auswählen und kopieren",
    privacy: "Enthält Versionen, Installationsstatus und aktuelle Fehlercodes. Keine Pfade oder Protokolle.",
    remaining: (time: string) => `Noch etwa ${time}`,
    space: (mb: string, path: string) => `Gib mindestens ${mb} MB auf dem Laufwerk mit ${path} frei und versuche es erneut.`,
    launchFailed: "Football Manager 27 konnte nicht gestartet werden. Öffne Steam und versuche es erneut.",
    busy: "Ein anderer Vorgang läuft. Warte, bis er abgeschlossen ist.",
  },
  nav: {
    sections: "Bereiche",
    home: "Start",
    changelog: "Änderungen",
    extras: "Extras",
    settings: "Einstellungen",
    minimise: "Minimieren",
    maximise: "Maximieren",
    restore: "Wiederherstellen",
    close: "Schließen",
  },

  common: {
    cancel: "Abbrechen",
    done: "Fertig",
    checkAgain: "Erneut prüfen",
    tryAgain: "Erneut versuchen",
    change: "Ändern",
    chooseFolder: "Ordner wählen",
    notFound: "Nicht gefunden",
    unknown: "Unbekannt",
    none: "Keine",
    dismiss: "Ausblenden",
    verifyGameFiles: "Spieldateien prüfen",
    updateTheApp: "App aktualisieren",
    openManualSteps: "Manuelle Schritte öffnen",
    troubleshooting: "Problembehandlung",
    or: (items: string[]) =>
      items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} oder ${items[items.length - 1]}`,
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Von dir gewählt",
  },

  tasks: {
    install: "CTRL 27 wird installiert",
    restore: "Original-Bundles werden wiederhergestellt",
    uninstall: "CTRL 27 wird deinstalliert",
    appUpdate: "CTRL Companion wird aktualisiert",
    trophies: "Pokale werden eingerichtet",
    trophyUndo: "Pokal-Einrichtung wird rückgängig gemacht",
  },

  progress: {
    gettingReady: "Wird vorbereitet",
    cancelling: "Wird abgebrochen",
    details: "Details",
    hideDetails: "Details ausblenden",
    almostDone: "Fast fertig. Lass die App geöffnet.",
    nothingLogged: "Noch nichts protokolliert.",
    downloadingApp: "App wird heruntergeladen",
    restarting: "Wird neu gestartet",
    steps: {
      checking: "Spieldateien werden geprüft",
      downloading: "Wird heruntergeladen",
      backingUp: "Original-Bundles werden gesichert",
      staging: "Dateien werden vorbereitet",
      swapping: "Wird installiert",
      finishing: "Wird abgeschlossen",
      restoring: "Original-Bundles werden wiederhergestellt",
      copying: "Pokalbilder werden kopiert",
      configuring: "Pokale werden eingerichtet",
    },
  },

  home: {
    checking: "Deine Spieldateien werden geprüft",
    yourLauncher: "deinem Launcher",
    installAnyway: "Trotzdem installieren",
    viewChangelog: "Änderungsprotokoll ansehen",
    failed: "Das hat nicht geklappt",
    restartAsAdmin: "Als Administrator neu starten",
    openWindowsSecurity: "Windows-Sicherheit öffnen",
    howToVerify: "So prüfst du die Spieldateien",

    facts: {
      installed: "Installiert",
      latest: "Aktuell",
      gameVersion: "Spielversion",
      game: "Spiel",
      gameFrom: (store: string) => `Spiel, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Nicht installiert",
      headline: (version: string) => `CTRL 27 ${version} installieren`,
      body: (size: string) =>
        `Lädt ${size} herunter. Die Original-Bundles deines Spiels werden vorher gesichert, und ein Klick stellt sie wieder her.`,
      button: "Installieren",
    },
    updateAvailable: {
      status: "Update verfügbar",
      headline: (version: string) => `CTRL 27 ${version} ist bereit`,
      body: (size: string) => `Lädt ${size} herunter. Nur die geänderten Dateien werden ersetzt.`,
      button: (version: string) => `Auf ${version} aktualisieren`,
    },
    repair: {
      status: "Reparatur nötig",
      headline: "Einige Dateien haben sich geändert",
      body: (count: number, version: string, size: string) =>
        count === 1
          ? `${n(count)} Element passt nicht mehr zu CTRL 27 ${version}. Die Reparatur lädt ${size} herunter und bringt es wieder in Ordnung.`
          : `${n(count)} Elemente passen nicht mehr zu CTRL 27 ${version}. Die Reparatur lädt ${size} herunter und bringt sie wieder in Ordnung.`,
      button: "Reparieren",
    },
    upToDate: {
      status: "Aktuell",
      headline: (version: string) => `CTRL 27 ${version} ist installiert`,
      body: "Öffne Football Manager 27, geh in die Einstellungen und wähle CTRL 27 als Skin.",
      button: "Aktuell",
    },
    missingFiles: {
      status: "Spieldateien fehlen",
      headline: "Einige Spieldateien fehlen",
      body: (count: number, fix: string) =>
        count === 1
          ? `${n(count)} Bundle wurde im Spielordner nicht gefunden. ${fix} und wähle danach „Erneut prüfen“.`
          : `${n(count)} Bundles wurden im Spielordner nicht gefunden. ${fix} und wähle danach „Erneut prüfen“.`,
      fixSteam: "Prüfe die Spieldateien mit Steam",
      fixLauncher: (launcher: string) => `Prüfe oder repariere das Spiel in ${launcher}`,
    },
    filesChanged: {
      status: "Spieldateien geändert",
      headline: "Einige Spieldateien passen nicht",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        count === 1
          ? `Dein Spiel ist auf ${gameVersion}, was CTRL 27 ${version} unterstützt, aber ${n(count)} Bundle ist nicht das Original des Spiels. Vielleicht hat eine andere Mod es geändert. Prüfe die Spieldateien in ${launcher} und wähle danach „Erneut prüfen“.`
          : `Dein Spiel ist auf ${gameVersion}, was CTRL 27 ${version} unterstützt, aber ${n(count)} Bundles sind nicht die Originale des Spiels. Vielleicht hat eine andere Mod sie geändert. Prüfe die Spieldateien in ${launcher} und wähle danach „Erneut prüfen“.`,
    },
    waiting: {
      status: "Warte auf ein CTRL-Update",
      headline: (gameVersion: string) => `Football Manager ist jetzt auf ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} wurde für ${builds} gebaut, und seine Bundles brauchen eine neue Version für ${gameVersion}. Bis dahin sieht der Skin nicht richtig aus. Diese App bietet dir das Update an, sobald es erscheint.`,
      headlineUnknown: "Das Spiel wurde aktualisiert",
      bodyUnknown:
        "Die Bundles von CTRL 27 brauchen eine neue Version für diese Spielversion. Bis dahin sieht der Skin nicht richtig aus. Diese App bietet dir das Update an, sobald es erscheint.",
    },
    gameTooOld: {
      status: "Spielupdate nötig",
      headline: (builds: string) => `Aktualisiere Football Manager auf ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Dein Spiel ist auf ${gameVersion}. CTRL 27 ${version} braucht ${builds} und funktioniert nicht mit älteren Versionen, deshalb kann es noch nicht installiert werden. Aktualisiere das Spiel in ${launcher} und wähle danach „Erneut prüfen“.`,
    },
    noManifest: {
      status: "Offline",
      headline: "Versionsinformationen nicht verfügbar",
      body: "Prüfe deine Verbindung und versuche es erneut.",
    },
    appUpdateRequired: {
      status: "App-Update nötig",
      headline: "Aktualisiere zuerst CTRL Companion",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} braucht CTRL Companion ${minApp} oder neuer. Du hast ${running}.`,
      button: (version: string) => `App auf ${version} aktualisieren`,
    },
    platformNotReleased: {
      status: "Noch nicht verfügbar",
      headlineMac: "Noch keine macOS-Bundles",
      headlineWin: "Noch keine Windows-Bundles",
      body: (version: string) =>
        `CTRL 27 ${version} wurde für diese Plattform noch nicht veröffentlicht. Prüfe nach der nächsten Version erneut.`,
    },

    gameRunning: {
      title: "Football Manager 27 läuft",
      body: "Schließe das Spiel vor der Installation. Dateien können nicht ersetzt werden, solange es geöffnet ist.",
    },
    recovered: {
      title: "Eine frühere Installation wurde nicht abgeschlossen",
      body: "Die Originaldateien wurden zurückgelegt, das Spiel ist also wie vorher. Du kannst neu beginnen.",
    },
    gamePass: {
      title: "Das sieht nach einer Game-Pass-Installation aus",
      body: "Der Game Pass sperrt den Spielordner oft. Wenn die Installation nicht hineinschreiben kann, nimm die manuellen Schritte.",
    },
    devCopy:
      "Der Skin-Ordner ist eine Git-Arbeitskopie. Die App lässt ihn deshalb in Ruhe und verwaltet nur die Bundles.",
    stale: "Du bist offline. Das sind die letzten Versionsinformationen, die die App gespeichert hat.",
    appUpdate: (version: string) => `CTRL Companion ${version} ist verfügbar`,

    untested: {
      title: (gameVersion: string) => `Nicht mit Football Manager ${gameVersion} getestet`,
      release: (version: string, builds: string) =>
        `CTRL 27 ${version} wurde für Football Manager ${builds} gebaut.`,
      installed:
        "Die installierten Dateien passen noch, der Skin funktioniert also vielleicht so, wie er ist. Wenn Bildschirme falsch aussehen, stelle in den Einstellungen die Originaldateien wieder her und warte auf die nächste CTRL-Version.",
      notInstalled:
        "Die Spieldateien, die es ersetzt, sind in deiner Version gleich. Es lässt sich also installieren, wurde damit aber nicht getestet. Wenn Bildschirme falsch aussehen, stellt ein Klick in den Einstellungen die Originale wieder her.",
    },
  },

  firstRun: {
    title: "Finde dein Spiel",
    several:
      "Es wurde mehr als eine Installation von Football Manager 27 gefunden. Wähle die, in die CTRL 27 installiert werden soll.",
    notFound:
      "Football Manager 27 wurde an den üblichen Orten nicht gefunden. Wähle den Ordner, in dem es installiert ist.",
    oneMore: "Das Spiel wurde gefunden. Ein Ordner fehlt noch.",
    gameFolder: "Spielordner",
    useThis: "Diesen nehmen",
    pickMac: "Wähle die App Football Manager 27 oder den Ordner, in dem sie liegt.",
    pickWin:
      "Wähle den Ordner, in dem fm.exe liegt. In Steam: Verwalten, dann Lokale Dateien durchsuchen.",
    userFolder: "Benutzerdatenordner",
    userHelp:
      "Das ist der Ordner mit deinen Spielständen, Skins und Grafiken. Wenn du das Spiel noch nicht gestartet hast, starte es einmal, damit der Ordner angelegt wird.",
  },

  changelog: {
    title: "Änderungsprotokoll",
    openOnGitHub: "Version auf GitHub öffnen",
    emptyTitle: "Noch keine Versionshinweise",
    emptyBody:
      "Versionshinweise erscheinen hier, sobald die App die Informationen zur neuesten Version geladen hat.",
    installed: "Installiert",
    latest: "Aktuell",
  },

  extras: {
    title: "Extras",
    trophies: "Pokale",
    intro:
      "Mit einem Pokalpaket zeigt CTRL 27 bei jedem Wettbewerb dessen eigenen Pokal. Ohne Paket zeigt es einen mitgelieferten Pokal.",
    noUserDirTitle: "Der Benutzerdatenordner ist noch nicht bekannt",
    noUserDirBody:
      "Pokale kommen in seinen Ordner graphics. Wähle zuerst den Benutzerdatenordner in den Einstellungen.",
    yourPack: "Dein Pokalpaket",
    openFolder: "Pokalordner öffnen",
    undo: "Rückgängig",
    setUp: "Einrichten",
    noPack: "Noch kein Pokalpaket. Folge den Schritten unten, um eines hinzuzufügen.",
    badNameTitle: "Ein Ordner namens trophies funktioniert im Spiel nicht",
    badNameBody:
      "Football Manager 27 zeigt keine Pokale aus einem Ordner mit diesem Namen. Schließe das Spiel und benenne den Ordner in trophy um, oder installiere das Paket unten erneut und entferne den alten Ordner.",
    updatePack: "Paket aktualisieren oder ersetzen",
    addPack: "Paket hinzufügen",
    downloadPack: "Das Trophies Megapack von sortitoutsi herunterladen",
    recommended: "Empfohlen",
    otherPacks:
      "Andere Pakete funktionieren auch, wenn ihre Bilder nach Wettbewerbs-ID benannt oder in einer config.xml zugeordnet sind.",
    getPack: "Paket holen",
    installZip: "ZIP installieren",
    installZipBody: "Die Bilder werden nach graphics/trophy kopiert, umbenannt und für CTRL 27 zugeordnet.",
    chooseZip: "ZIP wählen",
    ownFolder: "Hast du ein Paket selbst entpackt oder schon einen Pokalordner in graphics?",
    useFolder: "Ordner verwenden",
    states: {
      ready: "Bereit",
      needsSetup: "Einrichtung nötig",
      empty: "Leer",
      missing: "Nicht installiert",
    },
    noImages: "Keine Pokalbilder gefunden",
    trophyCount: (count: number) => `${n(count)} ${count === 1 ? "Pokal" : "Pokale"}`,
    unmatched: (count: number) => `${n(count)} nicht zugeordnet`,
  },

  settings: {
    title: "Einstellungen",
    folders: "Ordner",
    gameFolder: "Spielordner",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, Version ${version}` : store),
    openGameFolder: "Spielordner öffnen",
    userFolder: "Benutzerdatenordner",
    userDetail: "CTRL 27 kommt in seinen Ordner skins",
    openUserFolder: "Benutzerdatenordner öffnen",
    backups: "Sicherungen",
    originalBundles: "Original-Bundles",
    backupSize: (files: number, size: string) => `${n(files)} ${files === 1 ? "Datei" : "Dateien"}, ${size}`,
    nothingBackedUp: "Noch nichts gesichert",
    openBackupFolder: "Sicherungsordner öffnen",
    restoreTitle: "Original-Bundles wiederherstellen",
    restoreBody:
      "Legt die eigenen Bundles des Spiels zurück und behält den Skin-Ordner. Eine Datei, die das Spiel schon ersetzt hat, bleibt unberührt.",
    restore: "Wiederherstellen",
    verifyTitle: "Spieldateien mit Steam prüfen",
    verifyBody:
      "Steam ersetzt jede fehlende oder geänderte Spieldatei, auch die Bundles von CTRL 27. Nutze das, wenn das Spiel nicht lädt oder Dateien als geändert gemeldet werden.",
    verify: "Prüfen",
    uninstallTitle: "CTRL 27 deinstallieren",
    uninstallBody:
      "Stellt die Original-Bundles wieder her und entfernt die Skin-Dateien, die diese App installiert hat. Sonst wird nichts entfernt.",
    uninstall: "Deinstallieren",
    closeGame: "Schließe Football Manager 27, um wiederherzustellen oder zu deinstallieren.",
    app: "App",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `Version ${version} ist verfügbar.`,
    appChecks:
      "Die App sucht bei jedem Start nach einer neuen Version. Nichts wird installiert, ohne dass du auf einen Button drückst.",
    latestVersion: "Du hast die neueste Version.",
    checkFailed:
      "Die Suche nach einem App-Update ist fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.",
    checking: "Wird geprüft",
    checkForUpdates: "Nach Updates suchen",
    language: "Sprache",
    languageBody: "Die Sprache der App. Versionshinweise und das Protokoll bleiben auf Englisch.",
    logs: "Protokolle",
    logsBody:
      "Ein Textprotokoll dessen, was die App getan hat. Häng es an, wenn du ein Problem meldest. Es enthält Dateipfade und sonst nichts über dich.",
    openLogFolder: "Protokollordner öffnen",
    privacy:
      "CTRL Companion verbindet sich nur mit GitHub, um die Liste der Versionen zu lesen und Dateien herunterzuladen. Es sendet keine Daten über dich. Schriften: Big Shoulders und Geist, unter der SIL Open Font License.",
  },

  pickers: {
    gameFolder: "Ordner von Football Manager 27 wählen",
    userFolder: "Benutzerdatenordner von Football Manager 27 wählen",
    trophyPack: "Pokalpaket wählen",
    trophyFolder: "Pokalordner wählen",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} ist installiert`,
      replaced: (count: number) => `${n(count)} ${count === 1 ? "Bundle" : "Bundles"} ersetzt`,
      noneReplaced: "Keine Bundles mussten ersetzt werden",
      skinUpdated: ", und der Skin-Ordner ist aktuell.",
      end: ".",
      next: "Öffne Football Manager 27, geh in die Einstellungen und wähle CTRL 27 als Skin.",
      devCopy: "Der Skin-Ordner ist eine Git-Arbeitskopie und wurde deshalb nicht angefasst.",
    },
    restored: {
      titleUninstalled: "CTRL 27 ist entfernt",
      titleRestored: "Original-Bundles wiederhergestellt",
      restored: (count: number) =>
        `${n(count)} ${count === 1 ? "Bundle" : "Bundles"} aus der Sicherung wiederhergestellt.`,
      noneRestored: "Keine Bundles mussten wiederhergestellt werden.",
      skinFilesRemoved: (count: number) => `${n(count)} ${count === 1 ? "Skin-Datei" : "Skin-Dateien"} entfernt.`,
      leftAlone: (count: number) =>
        count === 1
          ? "1 Datei wurde schon vom Spiel ersetzt und blieb deshalb unberührt."
          : `${n(count)} Dateien wurden schon vom Spiel ersetzt und blieben deshalb unberührt.`,
      missingBackup:
        "Für die Dateien unten gibt es keine Sicherung. Klicke in Steam mit der rechten Maustaste auf Football Manager 27 und wähle „Eigenschaften“, „Installierte Dateien“, „Spieldateien auf Fehler überprüfen“, um sie wiederherzustellen.",
      skinLeftAlone: "Der Skin-Ordner wurde nicht von dieser App installiert und bleibt deshalb, wo er ist.",
      switchSkin: "Wenn CTRL 27 im Spiel noch ausgewählt ist, wechsle in den Spieleinstellungen zum Standard-Skin.",
    },
    appUpdateFailed: (reason: string) =>
      `Das App-Update wurde nicht installiert (${reason}). Versuche es erneut oder lade die neueste Version von GitHub herunter.`,
    installAnyway: {
      title: "Trotzdem installieren?",
      body: (version: string) =>
        `Diese Spieldateien passen zu keiner Spielversion, für die CTRL 27 ${version} gebaut wurde. Wahrscheinlich wurde das Spiel aktualisiert oder eine andere Mod hat sie geändert.`,
      risk: "Wenn du sie durch Bundles für eine andere Spielversion ersetzt, lädt das Spiel womöglich nicht mehr. Jede Datei wird vorher gesichert, und „Original-Bundles wiederherstellen“ in den Einstellungen legt sie zurück.",
      safer: "Sicherer ist es, auf die nächste Version von CTRL 27 zu warten.",
      confirm: "Trotzdem installieren",
    },
    restore: {
      title: "Original-Bundles wiederherstellen?",
      body: "Die eigenen Bundles des Spiels werden aus der Sicherung zurückkopiert. Der Skin-Ordner bleibt, aber ohne seine Bundles sieht CTRL 27 nicht richtig aus. Du kannst es jederzeit wieder installieren.",
      confirm: "Wiederherstellen",
    },
    uninstall: {
      title: "CTRL 27 deinstallieren?",
      body: "Die Original-Bundles werden wiederhergestellt und die Skin-Dateien, die diese App installiert hat, entfernt. Deine Spielstände und anderen Skins bleiben unberührt.",
      switchFirst: "Wenn CTRL 27 ausgewählt ist, wechsle vorher in den Spieleinstellungen zum Standard-Skin.",
      confirm: "Deinstallieren",
    },
    verifying: {
      title: "Steam prüft die Spieldateien",
      body: "Steam zeigt seinen eigenen Fortschritt und lädt alles herunter, was fehlt oder geändert wurde. Das kann ein paar Minuten dauern.",
      next: "Wenn Steam meldet, dass es fertig ist, komm hierher zurück und wähle auf Start „Erneut prüfen“.",
    },
    steamFailed: "Steam konnte nicht angesprochen werden",
    verify: {
      title: "Spieldateien mit Steam prüfen?",
      body: "Steam prüft jede Datei von Football Manager 27 und lädt frische Kopien von allem herunter, was fehlt oder geändert wurde.",
      withCtrl:
        "Dazu gehören auch die Bundles von CTRL 27, die Steam gegen die Originale des Spiels tauscht. Installiere CTRL 27 danach hier erneut.",
      withoutCtrl: "Änderungen, die andere Mods an den Dateien des Spiels gemacht haben, werden ebenfalls rückgängig gemacht.",
      untouched: "Deine Spielstände, dein Skins-Ordner und deine Sicherungen bleiben unberührt.",
      confirm: "Mit Steam prüfen",
    },
    badFolder: "Dieser Ordner funktioniert nicht",
    badFile: "Diese Datei funktioniert nicht",
    openFailed: "Der Ordner konnte nicht geöffnet werden",
    trophiesFailed: "Die Pokale wurden nicht eingerichtet",
    undoFailed: "Die Pokal-Einrichtung wurde nicht rückgängig gemacht",
    trophiesDone: {
      title: (count: number) =>
        count === 1 ? `${n(count)} Pokal ist eingerichtet` : `${n(count)} Pokale sind eingerichtet`,
      renamed: (count: number) =>
        count === 1
          ? `${n(count)} Bild wurde in <id>_trophy.png umbenannt, und config.xml ordnet es für CTRL 27 zu.`
          : `${n(count)} Bilder wurden in <id>_trophy.png umbenannt, und config.xml ordnet sie für CTRL 27 zu.`,
      alreadyNamed: "Die Bilder hatten schon die richtigen Namen. config.xml ordnet sie für CTRL 27 zu.",
      unmatched: (count: number) =>
        count === 1
          ? "1 Bild konnte keinem Wettbewerb zugeordnet werden und blieb deshalb unberührt."
          : `${n(count)} Bilder konnten keinem Wettbewerb zugeordnet werden und blieben deshalb unberührt.`,
      reload: "Wenn Football Manager 27 geöffnet ist, nutze „Skin neu laden“ oder starte das Spiel neu, um sie zu sehen.",
    },
    installPack: {
      title: "Dieses Pokalpaket installieren?",
      found: (count: number) =>
        `${n(count)} ${count === 1 ? "Pokal" : "Pokale"} gefunden. Die Bilder werden nach graphics/trophy in deinem Benutzerdatenordner kopiert, in <id>_trophy.png umbenannt und in config.xml für CTRL 27 zugeordnet.`,
      body: "Die Bilder werden nach graphics/trophy in deinem Benutzerdatenordner kopiert, in <id>_trophy.png umbenannt und in config.xml für CTRL 27 zugeordnet.",
      kept: "Vorhandene Bilder bleiben erhalten, außer das Paket hat ein neueres für denselben Wettbewerb.",
      confirm: "Installieren",
    },
    setUp: {
      title: "Diesen Ordner einrichten?",
      found: (count: number) => `${n(count)} ${count === 1 ? "Pokal" : "Pokale"} gefunden.`,
      rename: (count: number) =>
        count === 1
          ? "1 Bild wird an Ort und Stelle in <id>_trophy.png umbenannt, und config.xml wird neu geschrieben, um die Bilder für CTRL 27 zuzuordnen."
          : `${n(count)} Bilder werden an Ort und Stelle in <id>_trophy.png umbenannt, und config.xml wird neu geschrieben, um sie für CTRL 27 zuzuordnen.`,
      rewrite: "config.xml wird neu geschrieben, um die Bilder für CTRL 27 zuzuordnen.",
      undoable:
        "Die ursprüngliche config.xml wird neben der neuen aufbewahrt, und „Rückgängig“ stellt den Ordner wieder so her, wie er war.",
      badNameBody:
        "Football Manager 27 zeigt keine Pokale aus einem Ordner mit diesem Namen. Benenne ihn zuerst in trophy um und wähle ihn dann erneut.",
      confirm: "Einrichten",
    },
    undo: {
      title: "Pokal-Einrichtung rückgängig machen?",
      body: "Die Bilder bekommen ihre ursprünglichen Namen zurück, und die ursprüngliche config.xml wird wiederhergestellt. Es werden keine Bilder entfernt. CTRL 27 zeigt seinen mitgelieferten Pokal, bis der Ordner wieder eingerichtet ist.",
      confirm: "Rückgängig machen",
      doneTitle: "Der Pokalordner ist wieder wie vorher",
      renamed: (count: number) =>
        count === 1 ? `${n(count)} Bild zurückbenannt` : `${n(count)} Bilder zurückbenannt`,
      configRestored: ", und die ursprüngliche config.xml wiederhergestellt.",
      end: ".",
    },
    noTrophies: {
      title: "Dort wurden keine Pokale gefunden",
      body: "Ein Pokalpaket enthält PNG-Bilder, die nach Wettbewerbs-ID benannt sind, etwa 11.png, oder eine config.xml, die sie Wettbewerben zuordnet.",
    },
    alreadySetUp: {
      title: "Dieser Ordner ist schon eingerichtet",
      body: (count: number) =>
        count === 1
          ? `${n(count)} Pokal ist für CTRL 27 benannt und zugeordnet. Es gibt nichts zu tun.`
          : `${n(count)} Pokale sind für CTRL 27 benannt und zugeordnet. Es gibt nichts zu tun.`,
      badNameBody:
        "Football Manager 27 zeigt keine Pokale aus einem Ordner mit diesem Namen. Schließe das Spiel und benenne ihn dann in trophy um.",
    },
  },

  engine: {
    network: (reason: string) =>
      `Der Update-Server war nicht erreichbar (${reason}). Prüfe deine Verbindung und versuche es erneut.`,
    signature: (reason: string) =>
      `Das Versionsmanifest hat die Signaturprüfung nicht bestanden (${reason}). Es wurde nichts geändert. Versuche es später erneut.`,
    manifest: (reason: string) =>
      `Das Versionsmanifest ist ungültig (${reason}). Es wurde nichts geändert. Versuche es später erneut.`,
    hashMismatch: (name: string) =>
      `${name} passt nicht zur erwarteten Prüfsumme. Es wurde nichts geändert. Versuche es erneut.`,
    gameRunning: "Football Manager 27 läuft. Schließe das Spiel und versuche es erneut.",
    notWritable: (path: string, hint: string) => `CTRL Companion kann nicht in ${path} schreiben. ${hint}`,
    hintGamePass:
      "Der Game Pass sperrt diesen Ordner, deshalb kann CTRL Companion ihn nicht ändern. Folge stattdessen den manuellen Schritten in der README.",
    hintAdmin: "Starte CTRL Companion als Administrator neu und versuche es erneut.",
    hintMac:
      "Öffne Systemeinstellungen > Datenschutz & Sicherheit > App-Verwaltung, erlaube CTRL Companion und versuche es erneut.",
    hintDefender:
      "Die Windows-Sicherheit blockiert den Ordner mit dem überwachten Ordnerzugriff. Öffne Windows-Sicherheit > Viren- & Bedrohungsschutz > Ransomware-Schutz verwalten > App durch überwachten Ordnerzugriff zulassen, füge CTRL Companion hinzu und versuche es erneut.",
    hintFolder:
      "Möglicherweise blockiert ein Virenschutz oder Ransomware-Schutz den Ordner. Lass CTRL Companion dort zu oder wähle in den Einstellungen einen anderen Ordner.",
    blocked: (count: number) =>
      count === 1
        ? "1 Spieldatei passt zu keiner unterstützten Spielversion. Das Spiel wurde aktualisiert oder eine andere Mod hat sie geändert."
        : `${n(count)} Spieldateien passen zu keiner unterstützten Spielversion. Das Spiel wurde aktualisiert oder eine andere Mod hat sie geändert.`,
    missingGameFiles: (count: number) =>
      count === 1
        ? "1 Spieldatei fehlt. Nutze in Steam „Spieldateien auf Fehler überprüfen“ und versuche es dann erneut."
        : `${n(count)} Spieldateien fehlen. Nutze in Steam „Spieldateien auf Fehler überprüfen“ und versuche es dann erneut.`,
    cancelled: "Abgebrochen. Es wurde nichts geändert.",
    noGame: "Football Manager 27 wurde nicht gefunden. Wähle den Spielordner in den Einstellungen.",
    noUserDir: "Der Benutzerdatenordner von Football Manager 27 wurde nicht gefunden. Wähle ihn in den Einstellungen.",
    appTooOld: (required: string, running: string) =>
      `Diese Version braucht CTRL Companion ${required} oder neuer. Du hast ${running}. Aktualisiere zuerst die App.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 ist auf ${game}, und diese Version braucht ${required} oder neuer. Es wurde nichts geändert. Aktualisiere das Spiel und versuche es dann erneut.`,
    platformNotReleased: (platform: string) => `Diese Version hat noch keine Bundles für ${platform}.`,
    noRelease: "Es sind noch keine Versionsinformationen geladen. Prüfe deine Verbindung und versuche es erneut.",
  },
};

export default de;
