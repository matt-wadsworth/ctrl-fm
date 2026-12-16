// Every piece of text the app shows. Other languages copy this file and
// translate the values. Functions are for text that holds numbers or names,
// so each language can put them where its grammar needs them and handle its
// own plurals.
//
// Names stay as they are in every language: CTRL 27, CTRL Companion,
// Football Manager 27, Steam, Epic Games, Game Pass, GitHub, sortitoutsi.
// So do file and folder names: config.xml, graphics/trophy, fm.exe,
// <id>_trophy.png, and the folder names trophy and trophies.

const n = (value: number) => value.toLocaleString("en-GB");

const en = {
  update: {
    title: "Update CTRL Companion",
    restart: "CTRL Companion will restart automatically after the update.",
    notes: "What’s new",
    later: "Later",
    now: "Update now",
  },
  preview: {
    title: "Review changes",
    download: "Download size",
    space: "Estimated extra space",
    show: "View files",
    hide: "Hide files",
    replace: "Game files to replace",
    backups: "New backups",
    backup: "Back up first",
    unknown: "Unrecognised",
    installSkin: "Install the CTRL 27 skin folder",
    updateSkin: "Update the CTRL 27 skin folder",
    repairSkin: "Repair the CTRL 27 skin folder",
    changed: "The installation plan changed. Review the updated details and try again.",
  },
  tools: {
    play: "Play Football Manager 27",
    launching: "Starting Steam…",
    copy: "Copy diagnostics",
    copied: "Diagnostics copied",
    copyManually: "Select and copy this report",
    privacy: "Includes versions, installation status and recent error codes. No paths or log messages.",
    remaining: (time: string) => `About ${time} left`,
    space: (mb: string, path: string) => `Free at least ${mb} MB on the drive containing ${path} and try again.`,
    launchFailed: "Could not launch Football Manager 27. Open Steam and try again.",
    busy: "Another task is still running. Wait for it to finish.",
  },
  /** Window and tab chrome. */
  nav: {
    sections: "Sections",
    home: "Home",
    changelog: "Changelog",
    extras: "Extras",
    settings: "Settings",
    minimise: "Minimise",
    maximise: "Maximise",
    restore: "Restore",
    close: "Close",
  },

  common: {
    cancel: "Cancel",
    done: "Done",
    checkAgain: "Check again",
    tryAgain: "Try again",
    change: "Change",
    chooseFolder: "Choose folder",
    notFound: "Not found",
    unknown: "Unknown",
    none: "None",
    dismiss: "Dismiss",
    verifyGameFiles: "Verify game files",
    updateTheApp: "Update the app",
    openManualSteps: "Open the manual steps",
    troubleshooting: "Troubleshooting",
    /** Joins a list of game versions: "27.1.1 or 27.1.3". */
    or: (items: string[]) => items.join(" or "),
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Chosen by you",
  },

  /** The title above the progress bar while each job runs. */
  tasks: {
    install: "Installing CTRL 27",
    restore: "Restoring original bundles",
    uninstall: "Uninstalling CTRL 27",
    appUpdate: "Updating CTRL Companion",
    trophies: "Setting up trophies",
    trophyUndo: "Undoing trophy setup",
  },

  progress: {
    gettingReady: "Getting ready",
    cancelling: "Cancelling",
    details: "Details",
    hideDetails: "Hide details",
    almostDone: "Almost done. Keep the app open.",
    nothingLogged: "Nothing logged yet.",
    downloadingApp: "Downloading the app",
    restarting: "Restarting",
    steps: {
      checking: "Checking game files",
      downloading: "Downloading",
      backingUp: "Backing up original bundles",
      staging: "Preparing files",
      swapping: "Installing",
      finishing: "Finishing",
      restoring: "Restoring original bundles",
      copying: "Copying trophy images",
      configuring: "Setting up trophies",
    },
  },

  home: {
    checking: "Checking your game files",
    yourLauncher: "your game launcher",
    installAnyway: "Install anyway",
    viewChangelog: "View changelog",
    failed: "That did not work",
    restartAsAdmin: "Restart as administrator",
    openWindowsSecurity: "Open Windows Security",
    howToVerify: "How to verify game files",

    facts: {
      installed: "Installed",
      latest: "Latest",
      gameVersion: "Game version",
      game: "Game",
      gameFrom: (store: string) => `Game, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Not installed",
      headline: (version: string) => `Install CTRL 27 ${version}`,
      body: (size: string) => `Downloads ${size}. Your original game bundles are backed up first, and one click restores them.`,
      button: "Install",
    },
    updateAvailable: {
      status: "Update available",
      headline: (version: string) => `CTRL 27 ${version} is ready`,
      body: (size: string) => `Downloads ${size}. Only the files that changed are replaced.`,
      button: (version: string) => `Update to ${version}`,
    },
    repair: {
      status: "Needs repair",
      headline: "Some files have changed",
      body: (count: number, version: string, size: string) =>
        `${n(count)} ${count === 1 ? "item no longer matches" : "items no longer match"} CTRL 27 ${version}. Repair downloads ${size} and puts ${count === 1 ? "it" : "them"} right.`,
      button: "Repair",
    },
    upToDate: {
      status: "Up to date",
      headline: (version: string) => `CTRL 27 ${version} is installed`,
      body: "Open Football Manager 27, go to Preferences and choose CTRL 27 as your skin.",
      button: "Up to date",
    },
    missingFiles: {
      status: "Game files missing",
      headline: "Some game files are missing",
      body: (count: number, fix: string) =>
        `${n(count)} ${count === 1 ? "bundle" : "bundles"} could not be found in the game folder. ${fix}, then check again.`,
      fixSteam: "Verify the game files with Steam",
      fixLauncher: (launcher: string) => `Verify or repair the game in ${launcher}`,
    },
    filesChanged: {
      status: "Game files changed",
      headline: "Some game files do not match",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        `Your game is on ${gameVersion}, which CTRL 27 ${version} supports, but ${n(count)} ${count === 1 ? "bundle is" : "bundles are"} not the game's original. Another mod may have changed ${count === 1 ? "it" : "them"}. In ${launcher}, verify the game files, then check again.`,
    },
    waiting: {
      status: "Waiting for a CTRL update",
      headline: (gameVersion: string) => `Football Manager is now on ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} was built for ${builds}, and its bundles need a new release for ${gameVersion}. The skin will not look right until then. This app will offer the update when it is published.`,
      headlineUnknown: "The game has updated",
      bodyUnknown:
        "CTRL 27 bundles need a new release for this game build. The skin will not look right until then. This app will offer the update when it is published.",
    },
    gameTooOld: {
      status: "Game update needed",
      headline: (builds: string) => `Update Football Manager to ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Your game is on ${gameVersion}. CTRL 27 ${version} needs ${builds} and does not work on older versions, so it cannot be installed yet. Update the game in ${launcher}, then check again.`,
    },
    noManifest: {
      status: "Offline",
      headline: "Release information is unavailable",
      body: "Check your connection and try again.",
    },
    appUpdateRequired: {
      status: "App update needed",
      headline: "Update CTRL Companion first",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} needs CTRL Companion ${minApp} or newer. You have ${running}.`,
      button: (version: string) => `Update the app to ${version}`,
    },
    platformNotReleased: {
      status: "Not available yet",
      headlineMac: "No macOS bundles yet",
      headlineWin: "No Windows bundles yet",
      body: (version: string) => `CTRL 27 ${version} has not been published for this platform. Check again after the next release.`,
    },

    gameRunning: {
      title: "Football Manager 27 is running",
      body: "Close the game before installing. Files cannot be replaced while it is open.",
    },
    recovered: {
      title: "An earlier install did not finish",
      body: "The original files were put back, so the game is as it was. You can start again.",
    },
    gamePass: {
      title: "This looks like a Game Pass install",
      body: "Game Pass often keeps the game folder locked. If the install cannot write to it, use the manual steps.",
    },
    devCopy: "The skin folder is a git working copy, so the app leaves it alone and manages bundles only.",
    stale: "You are offline. This is the last release information the app saved.",
    appUpdate: (version: string) => `CTRL Companion ${version} is available`,

    untested: {
      title: (gameVersion: string) => `Not tested with Football Manager ${gameVersion}`,
      release: (version: string, builds: string) => `CTRL 27 ${version} was built for Football Manager ${builds}.`,
      installed:
        "The installed files still match, so the skin may work as it is. If screens look wrong, restore the original files in Settings and wait for the next CTRL release.",
      notInstalled:
        "The game files it replaces are the same on your version, so it can be installed, but it has not been tested there. One click in Settings restores the originals if screens look wrong.",
    },
  },

  firstRun: {
    title: "Find your game",
    several: "More than one Football Manager 27 install was found. Choose the one to install CTRL 27 into.",
    notFound: "Football Manager 27 was not found in the usual places. Choose the folder it is installed in.",
    oneMore: "The game was found. One more folder is needed.",
    gameFolder: "Game folder",
    useThis: "Use this",
    pickMac: "Pick the Football Manager 27 app, or the folder that holds it.",
    pickWin: "Pick the folder that holds fm.exe. In Steam: Manage, then Browse local files.",
    userFolder: "User folder",
    userHelp:
      "This is the folder that holds your saves, skins and graphics. If you have not started the game yet, start it once so the folder is created.",
  },

  changelog: {
    title: "Changelog",
    openOnGitHub: "Open the release on GitHub",
    emptyTitle: "No release notes yet",
    emptyBody: "Release notes appear here once the app has loaded the latest release information.",
    installed: "Installed",
    latest: "Latest",
  },

  extras: {
    title: "Extras",
    trophies: "Trophies",
    intro: "CTRL 27 shows each competition's own trophy when you have a trophy pack. Without one, it shows a built-in trophy.",
    noUserDirTitle: "The user folder is not known yet",
    noUserDirBody: "Trophies go in its graphics folder. Choose the user folder in Settings first.",
    yourPack: "Your trophy pack",
    openFolder: "Open the trophy folder",
    undo: "Undo",
    setUp: "Set up",
    noPack: "No trophy pack yet. Follow the steps below to add one.",
    badNameTitle: "A folder named trophies does not work in the game",
    badNameBody:
      "Football Manager 27 does not show trophies from a folder with that name. Close the game, then rename the folder to trophy, or install the pack again below and remove the old folder.",
    updatePack: "Update or replace the pack",
    addPack: "Add a pack",
    downloadPack: "Download the sortitoutsi Trophies Megapack",
    recommended: "Recommended",
    otherPacks: "Other packs work too, when their images are named by competition ID or mapped in a config.xml.",
    getPack: "Get the pack",
    installZip: "Install the ZIP",
    installZipBody: "Its images are copied to graphics/trophy, renamed and mapped for CTRL 27.",
    chooseZip: "Choose ZIP",
    ownFolder: "Extracted a pack yourself, or already have a trophy folder in graphics?",
    useFolder: "Use a folder",
    states: {
      ready: "Ready",
      needsSetup: "Needs setup",
      empty: "Empty",
      missing: "Not installed",
    },
    noImages: "No trophy images found",
    trophyCount: (count: number) => `${n(count)} ${count === 1 ? "trophy" : "trophies"}`,
    unmatched: (count: number) => `${n(count)} unmatched`,
  },

  settings: {
    title: "Settings",
    folders: "Folders",
    gameFolder: "Game folder",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, version ${version}` : store),
    openGameFolder: "Open the game folder",
    userFolder: "User folder",
    userDetail: "CTRL 27 goes in its skins folder",
    openUserFolder: "Open the user folder",
    backups: "Backups",
    originalBundles: "Original bundles",
    backupSize: (files: number, size: string) => `${n(files)} ${files === 1 ? "file" : "files"}, ${size}`,
    nothingBackedUp: "Nothing backed up yet",
    openBackupFolder: "Open the backup folder",
    restoreTitle: "Restore original bundles",
    restoreBody: "Puts the game's own bundles back and keeps the skin folder. A file the game has already replaced is left alone.",
    restore: "Restore",
    verifyTitle: "Verify game files with Steam",
    verifyBody:
      "Steam replaces any game file that is missing or changed, CTRL 27 bundles included. Use it when the game will not load or files are reported as changed.",
    verify: "Verify",
    uninstallTitle: "Uninstall CTRL 27",
    uninstallBody: "Restores the original bundles and removes the skin files this app installed. Nothing else is removed.",
    uninstall: "Uninstall",
    closeGame: "Close Football Manager 27 to restore or uninstall.",
    app: "App",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `Version ${version} is available.`,
    appChecks: "The app checks for a new version each time it opens. Nothing installs without you pressing a button.",
    latestVersion: "You have the latest version.",
    checkFailed: "Could not check for an app update. Check your connection and try again.",
    checking: "Checking",
    checkForUpdates: "Check for updates",
    language: "Language",
    languageBody: "The language the app is shown in. Release notes and the log stay in English.",
    logs: "Logs",
    logsBody: "A plain text record of what the app did. Attach it when you report a problem. It holds file paths and nothing else about you.",
    openLogFolder: "Open log folder",
    privacy:
      "CTRL Companion only connects to GitHub, to read the release list and download files. It sends no data about you. Fonts: Big Shoulders and Geist, under the SIL Open Font License.",
  },

  /** Titles of the system file pickers. */
  pickers: {
    gameFolder: "Choose the Football Manager 27 folder",
    userFolder: "Choose the Football Manager 27 user folder",
    trophyPack: "Choose a trophy pack",
    trophyFolder: "Choose a trophy folder",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} is installed`,
      replaced: (count: number) => `${n(count)} ${count === 1 ? "bundle" : "bundles"} replaced`,
      noneReplaced: "No bundles needed replacing",
      skinUpdated: ", and the skin folder is up to date.",
      end: ".",
      next: "Open Football Manager 27, go to Preferences and choose CTRL 27 as your skin.",
      devCopy: "The skin folder is a git working copy, so it was left alone.",
    },
    restored: {
      titleUninstalled: "CTRL 27 is removed",
      titleRestored: "Original bundles restored",
      restored: (count: number) => `${n(count)} ${count === 1 ? "bundle" : "bundles"} restored from backup.`,
      noneRestored: "No bundles needed restoring.",
      skinFilesRemoved: (count: number) => `${n(count)} ${count === 1 ? "skin file" : "skin files"} removed.`,
      leftAlone: (count: number) =>
        count === 1
          ? "1 file had already been replaced by the game, so it was left alone."
          : `${n(count)} files had already been replaced by the game, so they were left alone.`,
      missingBackup:
        "There is no backup for the files below. In Steam, right-click Football Manager 27, then choose Properties, Installed Files, Verify integrity of game files to restore them.",
      skinLeftAlone: "The skin folder was not installed by this app, so it was left where it is.",
      switchSkin: "If CTRL 27 is still selected in the game, switch to the default skin in Preferences.",
    },
    appUpdateFailed: (reason: string) =>
      `The app update did not install (${reason}). Try again, or download the latest version from GitHub.`,
    installAnyway: {
      title: "Install anyway?",
      body: (version: string) =>
        `These game files do not match any game build CTRL 27 ${version} was made for. The game has probably updated, or another mod has changed them.`,
      risk: "Replacing them with bundles built for a different game build can stop the game from loading. Each file is backed up first, and Restore original bundles in Settings puts them back.",
      safer: "It is safer to wait for the next CTRL 27 release.",
      confirm: "Install anyway",
    },
    restore: {
      title: "Restore original bundles?",
      body: "The game's own bundles are copied back from backup. The skin folder stays, but CTRL 27 will not look right without its bundles. You can install again at any time.",
      confirm: "Restore",
    },
    uninstall: {
      title: "Uninstall CTRL 27?",
      body: "The original bundles are restored and the skin files this app installed are removed. Your saves and other skins are not touched.",
      switchFirst: "Switch to the default skin in the game's Preferences first, if CTRL 27 is selected.",
      confirm: "Uninstall",
    },
    verifying: {
      title: "Steam is verifying the game files",
      body: "Steam shows its own progress and downloads anything that is missing or changed. This can take a few minutes.",
      next: "When Steam says it has finished, come back here and choose Check again on Home.",
    },
    steamFailed: "Steam could not be asked",
    verify: {
      title: "Verify game files with Steam?",
      body: "Steam checks every Football Manager 27 file and downloads fresh copies of any that are missing or changed.",
      withCtrl:
        "That includes the CTRL 27 bundles, which Steam swaps back for the game's originals. Install CTRL 27 again here afterwards.",
      withoutCtrl: "Changes other mods made to the game's own files are undone as well.",
      untouched: "Your saves, skins folder and backups are not touched.",
      confirm: "Verify with Steam",
    },
    badFolder: "That folder will not work",
    badFile: "That file will not work",
    openFailed: "Could not open the folder",
    trophiesFailed: "The trophies were not set up",
    undoFailed: "The trophy setup was not undone",
    trophiesDone: {
      title: (count: number) => `${n(count)} ${count === 1 ? "trophy is" : "trophies are"} set up`,
      renamed: (count: number) =>
        `${n(count)} ${count === 1 ? "image" : "images"} renamed to <id>_trophy.png, and config.xml maps them for CTRL 27.`,
      alreadyNamed: "The images already had the right names. config.xml maps them for CTRL 27.",
      unmatched: (count: number) =>
        count === 1
          ? "1 image could not be matched to a competition, so it was left alone."
          : `${n(count)} images could not be matched to a competition, so they were left alone.`,
      reload: "If Football Manager 27 is open, use Reload Skin or restart the game to see them.",
    },
    installPack: {
      title: "Install this trophy pack?",
      found: (count: number) =>
        `${n(count)} ${count === 1 ? "trophy" : "trophies"} found. The images are copied to graphics/trophy in your user folder, renamed to <id>_trophy.png and mapped in config.xml for CTRL 27.`,
      body: "Its images are copied to graphics/trophy in your user folder, renamed to <id>_trophy.png and mapped in config.xml for CTRL 27.",
      kept: "Images already there are kept, unless the pack has a newer one for the same competition.",
      confirm: "Install",
    },
    setUp: {
      title: "Set up this folder?",
      found: (count: number) => `${n(count)} ${count === 1 ? "trophy" : "trophies"} found.`,
      rename: (count: number) =>
        count === 1
          ? "1 image is renamed to <id>_trophy.png where it is, and config.xml is rewritten to map them for CTRL 27."
          : `${n(count)} images are renamed to <id>_trophy.png where they are, and config.xml is rewritten to map them for CTRL 27.`,
      rewrite: "config.xml is rewritten to map them for CTRL 27.",
      undoable: "The original config.xml is kept beside the new one, and Undo puts the folder back as it was.",
      badNameBody: "Football Manager 27 does not show trophies from a folder with that name. Rename it to trophy first, then choose it again.",
      confirm: "Set up",
    },
    undo: {
      title: "Undo the trophy setup?",
      body: "The images get their original names back and the original config.xml is restored. No images are removed. CTRL 27 shows its built-in trophy until the folder is set up again.",
      confirm: "Undo",
      doneTitle: "The trophy folder is back as it was",
      renamed: (count: number) => `${n(count)} ${count === 1 ? "image" : "images"} renamed back`,
      configRestored: ", and the original config.xml restored.",
      end: ".",
    },
    noTrophies: {
      title: "No trophies were found there",
      body: "A trophy pack has PNG images named by competition ID, such as 11.png, or a config.xml that maps them to competitions.",
    },
    alreadySetUp: {
      title: "That folder is already set up",
      body: (count: number) =>
        `${n(count)} ${count === 1 ? "trophy is" : "trophies are"} named and mapped for CTRL 27. There is nothing to do.`,
      badNameBody:
        "Football Manager 27 does not show trophies from a folder with that name. Close the game, then rename it to trophy.",
    },
  },

  /**
   * Messages from the app's engine. The engine writes them in English (see
   * core/src/error.rs), and the app swaps in these when it recognises one.
   * Anything it does not recognise is shown as the engine wrote it.
   */
  engine: {
    network: (reason: string) => `Could not reach the release server (${reason}). Check your connection and try again.`,
    signature: (reason: string) =>
      `The release manifest failed its signature check (${reason}). Nothing was changed. Try again later.`,
    manifest: (reason: string) => `The release manifest is not valid (${reason}). Nothing was changed. Try again later.`,
    hashMismatch: (name: string) => `${name} did not match its expected checksum. Nothing was changed. Try again.`,
    gameRunning: "Football Manager 27 is running. Close the game and try again.",
    notWritable: (path: string, hint: string) => `CTRL Companion cannot write to ${path}. ${hint}`,
    hintGamePass:
      "Game Pass keeps this folder locked, so CTRL Companion cannot change it. Use the manual steps in the README instead.",
    hintAdmin: "Restart CTRL Companion as administrator and try again.",
    hintMac: "Open System Settings > Privacy & Security > App Management, allow CTRL Companion, then try again.",
    hintDefender:
      "Windows Security is blocking it with Controlled folder access. Open Windows Security > Virus & threat protection > Manage ransomware protection > Allow an app through Controlled folder access, add CTRL Companion, then try again.",
    hintFolder:
      "Antivirus or ransomware protection may be blocking it. Allow CTRL Companion there, or choose another folder in Settings.",
    blocked: (count: number) =>
      count === 1
        ? "1 game file does not match a supported game build. The game has updated, or another mod has changed it."
        : `${n(count)} game files do not match a supported game build. The game has updated, or another mod has changed them.`,
    missingGameFiles: (count: number) =>
      count === 1
        ? "1 game file is missing. In Steam, use Verify integrity of game files, then try again."
        : `${n(count)} game files are missing. In Steam, use Verify integrity of game files, then try again.`,
    cancelled: "Cancelled. Nothing was changed.",
    noGame: "Football Manager 27 was not found. Choose the game folder in Settings.",
    noUserDir: "The Football Manager 27 user folder was not found. Choose it in Settings.",
    appTooOld: (required: string, running: string) =>
      `This release needs CTRL Companion ${required} or newer. You have ${running}. Update the app first.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 is on ${game}, and this release needs ${required} or newer. Nothing was changed. Update the game, then try again.`,
    platformNotReleased: (platform: string) => `This release has no bundles for ${platform} yet.`,
    noRelease: "No release information is loaded yet. Check your connection and try again.",
  },
};

export type Strings = typeof en;

export default en;
