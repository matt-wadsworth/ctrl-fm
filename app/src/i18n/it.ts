import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("it");

const it: Strings = {
  update: {
    title: "Aggiorna CTRL Companion",
    restart: "CTRL Companion si riavvierà automaticamente dopo l’aggiornamento.",
    notes: "Novità",
    later: "Più tardi",
    now: "Aggiorna ora",
  },
  preview: {
    title: "Controlla le modifiche",
    download: "Dimensione download",
    space: "Spazio aggiuntivo stimato",
    show: "Mostra file",
    hide: "Nascondi file",
    replace: "File di gioco da sostituire",
    backups: "Nuovi backup",
    backup: "Backup prima della sostituzione",
    unknown: "Non riconosciuto",
    installSkin: "Installa la cartella della skin CTRL 27",
    updateSkin: "Aggiorna la cartella della skin CTRL 27",
    repairSkin: "Ripara la cartella della skin CTRL 27",
    changed: "Il piano di installazione è cambiato. Controlla i dettagli e riprova.",
  },
  tools: {
    play: "Gioca a Football Manager 27",
    launching: "Avvio di Steam…",
    copy: "Copia diagnostica",
    copied: "Diagnostica copiata",
    copyManually: "Seleziona e copia il rapporto",
    privacy: "Include versioni, stato di installazione e codici di errore recenti. Nessun percorso o registro.",
    remaining: (time: string) => `Circa ${time} rimanenti`,
    space: (mb: string, path: string) => `Libera almeno ${mb} MB sul disco che contiene ${path} e riprova.`,
    launchFailed: "Impossibile avviare Football Manager 27. Apri Steam e riprova.",
    busy: "Un’altra operazione è in corso. Attendi che finisca.",
  },
  nav: {
    sections: "Sezioni",
    home: "Home",
    changelog: "Modifiche",
    extras: "Extra",
    settings: "Impostazioni",
    minimise: "Riduci a icona",
    maximise: "Ingrandisci",
    restore: "Ripristina",
    close: "Chiudi",
  },

  common: {
    cancel: "Annulla",
    done: "Fine",
    checkAgain: "Controlla di nuovo",
    tryAgain: "Riprova",
    change: "Cambia",
    chooseFolder: "Scegli cartella",
    notFound: "Non trovato",
    unknown: "Sconosciuto",
    none: "Nessuno",
    dismiss: "Ignora",
    verifyGameFiles: "Verifica i file del gioco",
    updateTheApp: "Aggiorna l’app",
    openManualSteps: "Apri i passaggi manuali",
    troubleshooting: "Risoluzione dei problemi",
    or: (items: string[]) => items.join(" o "),
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Scelto da te",
  },

  tasks: {
    install: "Installazione di CTRL 27",
    restore: "Ripristino dei bundle originali",
    uninstall: "Disinstallazione di CTRL 27",
    appUpdate: "Aggiornamento di CTRL Companion",
    trophies: "Configurazione dei trofei",
    trophyUndo: "Annullamento della configurazione dei trofei",
  },

  progress: {
    gettingReady: "Preparazione",
    cancelling: "Annullamento",
    details: "Dettagli",
    hideDetails: "Nascondi dettagli",
    almostDone: "Quasi fatto. Tieni l’app aperta.",
    nothingLogged: "Il log è ancora vuoto.",
    downloadingApp: "Download dell’app",
    restarting: "Riavvio",
    steps: {
      checking: "Controllo dei file del gioco",
      downloading: "Download",
      backingUp: "Backup dei bundle originali",
      staging: "Preparazione dei file",
      swapping: "Installazione",
      finishing: "Completamento",
      restoring: "Ripristino dei bundle originali",
      copying: "Copia delle immagini dei trofei",
      configuring: "Configurazione dei trofei",
    },
  },

  home: {
    checking: "Controllo dei file del gioco",
    yourLauncher: "il tuo launcher",
    installAnyway: "Installa comunque",
    viewChangelog: "Vedi le modifiche",
    failed: "Non ha funzionato",
    restartAsAdmin: "Riavvia come amministratore",
    openWindowsSecurity: "Apri Sicurezza di Windows",
    howToVerify: "Come verificare i file del gioco",

    facts: {
      installed: "Installata",
      latest: "Ultima",
      gameVersion: "Versione del gioco",
      game: "Gioco",
      gameFrom: (store: string) => `Gioco, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Non installata",
      headline: (version: string) => `Installa CTRL 27 ${version}`,
      body: (size: string) =>
        `Da scaricare: ${size}. Prima viene fatto un backup dei bundle originali del gioco, e con un clic li ripristini.`,
      button: "Installa",
    },
    updateAvailable: {
      status: "Aggiornamento disponibile",
      headline: (version: string) => `CTRL 27 ${version} è pronta`,
      body: (size: string) => `Da scaricare: ${size}. Vengono sostituiti solo i file modificati.`,
      button: (version: string) => `Aggiorna alla ${version}`,
    },
    repair: {
      status: "Da riparare",
      headline: "Alcuni file sono cambiati",
      body: (count: number, version: string, size: string) =>
        count === 1
          ? `${n(count)} elemento non corrisponde più a CTRL 27 ${version}. La riparazione scarica ${size} e lo sistema.`
          : `${n(count)} elementi non corrispondono più a CTRL 27 ${version}. La riparazione scarica ${size} e li sistema.`,
      button: "Ripara",
    },
    upToDate: {
      status: "Aggiornata",
      headline: (version: string) => `CTRL 27 ${version} è installata`,
      body: "Apri Football Manager 27, vai nelle Preferenze e scegli CTRL 27 come skin.",
      button: "Aggiornata",
    },
    missingFiles: {
      status: "File del gioco mancanti",
      headline: "Mancano alcuni file del gioco",
      body: (count: number, fix: string) =>
        `${n(count)} ${count === 1 ? "bundle non è stato trovato" : "bundle non sono stati trovati"} nella cartella del gioco. ${fix}, poi controlla di nuovo.`,
      fixSteam: "Verifica i file del gioco con Steam",
      fixLauncher: (launcher: string) => `Verifica o ripara il gioco con ${launcher}`,
    },
    filesChanged: {
      status: "File del gioco modificati",
      headline: "Alcuni file del gioco non corrispondono",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        `Il tuo gioco è alla versione ${gameVersion}, supportata da CTRL 27 ${version}, ma ${n(count)} ${count === 1 ? "bundle non è l’originale del gioco. Un’altra mod potrebbe averlo modificato" : "bundle non sono gli originali del gioco. Un’altra mod potrebbe averli modificati"}. Verifica i file del gioco con ${launcher}, poi controlla di nuovo.`,
    },
    waiting: {
      status: "In attesa di un aggiornamento di CTRL",
      headline: (gameVersion: string) => `Football Manager ora è alla ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} è stata creata per la ${builds}, e i suoi bundle hanno bisogno di una nuova versione per la ${gameVersion}. Fino ad allora la skin non si vedrà bene. Questa app ti proporrà l’aggiornamento appena sarà pubblicato.`,
      headlineUnknown: "Il gioco si è aggiornato",
      bodyUnknown:
        "I bundle di CTRL 27 hanno bisogno di una nuova versione per questa build del gioco. Fino ad allora la skin non si vedrà bene. Questa app ti proporrà l’aggiornamento appena sarà pubblicato.",
    },
    gameTooOld: {
      status: "Serve aggiornare il gioco",
      headline: (builds: string) => `Aggiorna Football Manager alla ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Il tuo gioco è alla ${gameVersion}. CTRL 27 ${version} richiede la ${builds} e non funziona sulle versioni precedenti, quindi non si può ancora installare. Aggiorna il gioco con ${launcher}, poi controlla di nuovo.`,
    },
    noManifest: {
      status: "Offline",
      headline: "Informazioni sulla versione non disponibili",
      body: "Controlla la connessione e riprova.",
    },
    appUpdateRequired: {
      status: "Serve aggiornare l’app",
      headline: "Prima aggiorna CTRL Companion",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} richiede CTRL Companion ${minApp} o successiva. Tu hai la ${running}.`,
      button: (version: string) => `Aggiorna l’app alla ${version}`,
    },
    platformNotReleased: {
      status: "Non ancora disponibile",
      headlineMac: "Ancora nessun bundle per macOS",
      headlineWin: "Ancora nessun bundle per Windows",
      body: (version: string) =>
        `CTRL 27 ${version} non è stata pubblicata per questa piattaforma. Controlla di nuovo dopo la prossima versione.`,
    },

    gameRunning: {
      title: "Football Manager 27 è aperto",
      body: "Chiudi il gioco prima di installare. I file non si possono sostituire mentre è aperto.",
    },
    recovered: {
      title: "Un’installazione precedente non è stata completata",
      body: "I file originali sono stati rimessi al loro posto, quindi il gioco è com’era. Puoi ricominciare.",
    },
    gamePass: {
      title: "Sembra un’installazione Game Pass",
      body: "Game Pass spesso tiene bloccata la cartella del gioco. Se l’installazione non riesce a scriverci, usa i passaggi manuali.",
    },
    devCopy: "La cartella della skin è una copia di lavoro git, quindi l’app non la tocca e gestisce solo i bundle.",
    stale: "Sei offline. Queste sono le ultime informazioni sulla versione salvate dall’app.",
    appUpdate: (version: string) => `È disponibile CTRL Companion ${version}`,

    untested: {
      title: (gameVersion: string) => `Non testata con Football Manager ${gameVersion}`,
      release: (version: string, builds: string) => `CTRL 27 ${version} è stata creata per Football Manager ${builds}.`,
      installed:
        "I file installati corrispondono ancora, quindi la skin potrebbe funzionare così com’è. Se le schermate non appaiono corrette, ripristina i file originali nelle Impostazioni e aspetta la prossima versione di CTRL.",
      notInstalled:
        "I file del gioco che sostituisce sono uguali nella tua versione, quindi si può installare, ma non è stata testata lì. Se le schermate non appaiono corrette, un clic nelle Impostazioni ripristina gli originali.",
    },
  },

  firstRun: {
    title: "Trova il gioco",
    several: "Sono state trovate più installazioni di Football Manager 27. Scegli quella in cui installare CTRL 27.",
    notFound: "Football Manager 27 non è stato trovato nei soliti posti. Scegli la cartella in cui è installato.",
    oneMore: "Il gioco è stato trovato. Serve ancora una cartella.",
    gameFolder: "Cartella del gioco",
    useThis: "Usa questa",
    pickMac: "Scegli l’app Football Manager 27, o la cartella che la contiene.",
    pickWin: "Scegli la cartella che contiene fm.exe. In Steam: Gestisci, poi Sfoglia i file locali.",
    userFolder: "Cartella dei dati utente",
    userHelp:
      "È la cartella che contiene i tuoi salvataggi, le skin e la grafica. Se non hai ancora avviato il gioco, avvialo una volta per creare la cartella.",
  },

  changelog: {
    title: "Registro delle modifiche",
    openOnGitHub: "Apri la versione su GitHub",
    emptyTitle: "Ancora nessuna nota di rilascio",
    emptyBody: "Le note di rilascio compaiono qui quando l’app ha caricato le informazioni sull’ultima versione.",
    installed: "Installata",
    latest: "Ultima",
  },

  extras: {
    title: "Extra",
    trophies: "Trofei",
    intro:
      "CTRL 27 mostra il trofeo di ogni competizione quando hai un pacchetto trofei. Senza, mostra un trofeo incluso nella skin.",
    noUserDirTitle: "La cartella dei dati utente non è ancora nota",
    noUserDirBody: "I trofei vanno nella sua cartella graphics. Prima scegli la cartella dei dati utente nelle Impostazioni.",
    yourPack: "Il tuo pacchetto trofei",
    openFolder: "Apri la cartella dei trofei",
    undo: "Annulla",
    setUp: "Configura",
    noPack: "Ancora nessun pacchetto trofei. Segui i passaggi qui sotto per aggiungerne uno.",
    badNameTitle: "Una cartella chiamata trophies non funziona nel gioco",
    badNameBody:
      "Football Manager 27 non mostra i trofei di una cartella con quel nome. Chiudi il gioco, poi rinomina la cartella in trophy, oppure installa di nuovo il pacchetto qui sotto e rimuovi la vecchia cartella.",
    updatePack: "Aggiorna o sostituisci il pacchetto",
    addPack: "Aggiungi un pacchetto",
    downloadPack: "Scarica il Trophies Megapack di sortitoutsi",
    recommended: "Consigliato",
    otherPacks:
      "Funzionano anche altri pacchetti, se le loro immagini hanno come nome l’ID della competizione o sono associate in un config.xml.",
    getPack: "Scarica il pacchetto",
    installZip: "Installa lo ZIP",
    installZipBody: "Le sue immagini vengono copiate in graphics/trophy, rinominate e associate per CTRL 27.",
    chooseZip: "Scegli ZIP",
    ownFolder: "Hai estratto un pacchetto da solo, o hai già una cartella dei trofei in graphics?",
    useFolder: "Usa una cartella",
    states: {
      ready: "Pronto",
      needsSetup: "Da configurare",
      empty: "Vuoto",
      missing: "Non installato",
    },
    noImages: "Nessuna immagine di trofeo trovata",
    trophyCount: (count: number) => `${n(count)} ${count === 1 ? "trofeo" : "trofei"}`,
    unmatched: (count: number) => `${n(count)} non ${count === 1 ? "associato" : "associati"}`,
  },

  settings: {
    title: "Impostazioni",
    folders: "Cartelle",
    gameFolder: "Cartella del gioco",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, versione ${version}` : store),
    openGameFolder: "Apri la cartella del gioco",
    userFolder: "Cartella dei dati utente",
    userDetail: "CTRL 27 va nella sua cartella skins",
    openUserFolder: "Apri la cartella dei dati utente",
    backups: "Backup",
    originalBundles: "Bundle originali",
    backupSize: (files: number, size: string) => `${n(files)} file, ${size}`,
    nothingBackedUp: "Ancora nessun backup",
    openBackupFolder: "Apri la cartella dei backup",
    restoreTitle: "Ripristina i bundle originali",
    restoreBody:
      "Rimette i bundle del gioco e conserva la cartella della skin. Un file che il gioco ha già sostituito non viene toccato.",
    restore: "Ripristina",
    verifyTitle: "Verifica i file del gioco con Steam",
    verifyBody:
      "Steam sostituisce ogni file del gioco mancante o modificato, compresi i bundle di CTRL 27. Usalo quando il gioco non si carica o i file risultano modificati.",
    verify: "Verifica",
    uninstallTitle: "Disinstalla CTRL 27",
    uninstallBody:
      "Ripristina i bundle originali e rimuove i file della skin installati da questa app. Nient’altro viene rimosso.",
    uninstall: "Disinstalla",
    closeGame: "Chiudi Football Manager 27 per ripristinare o disinstallare.",
    app: "App",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `È disponibile la versione ${version}.`,
    appChecks:
      "L’app cerca una nuova versione ogni volta che si apre. Non si installa nulla finché non premi un pulsante.",
    latestVersion: "Hai l’ultima versione.",
    checkFailed: "Impossibile cercare un aggiornamento dell’app. Controlla la connessione e riprova.",
    checking: "Controllo in corso",
    checkForUpdates: "Cerca aggiornamenti",
    language: "Lingua",
    languageBody: "La lingua in cui è mostrata l’app. Le note di rilascio e il log restano in inglese.",
    logs: "Log",
    logsBody:
      "Un registro in testo semplice di ciò che ha fatto l’app. Allegalo quando segnali un problema. Contiene i percorsi dei file e nient’altro su di te.",
    openLogFolder: "Apri la cartella dei log",
    privacy:
      "CTRL Companion si collega solo a GitHub, per leggere l’elenco delle versioni e scaricare i file. Non invia dati su di te. Font: Big Shoulders e Geist, con licenza SIL Open Font License.",
  },

  pickers: {
    gameFolder: "Scegli la cartella di Football Manager 27",
    userFolder: "Scegli la cartella dei dati utente di Football Manager 27",
    trophyPack: "Scegli un pacchetto trofei",
    trophyFolder: "Scegli una cartella dei trofei",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} è installata`,
      replaced: (count: number) => `${n(count)} bundle ${count === 1 ? "sostituito" : "sostituiti"}`,
      noneReplaced: "Nessun bundle da sostituire",
      skinUpdated: ", e la cartella della skin è aggiornata.",
      end: ".",
      next: "Apri Football Manager 27, vai nelle Preferenze e scegli CTRL 27 come skin.",
      devCopy: "La cartella della skin è una copia di lavoro git, quindi non è stata toccata.",
    },
    restored: {
      titleUninstalled: "CTRL 27 è stata rimossa",
      titleRestored: "Bundle originali ripristinati",
      restored: (count: number) => `${n(count)} bundle ${count === 1 ? "ripristinato" : "ripristinati"} dal backup.`,
      noneRestored: "Nessun bundle da ripristinare.",
      skinFilesRemoved: (count: number) => `${n(count)} file della skin ${count === 1 ? "rimosso" : "rimossi"}.`,
      leftAlone: (count: number) =>
        count === 1
          ? "1 file era già stato sostituito dal gioco, quindi non è stato toccato."
          : `${n(count)} file erano già stati sostituiti dal gioco, quindi non sono stati toccati.`,
      missingBackup:
        "Non c’è un backup per i file qui sotto. Per ripristinarli, in Steam fai clic destro su Football Manager 27, poi scegli Proprietà, File installati, Verifica integrità dei file di gioco.",
      skinLeftAlone: "La cartella della skin non è stata installata da questa app, quindi è rimasta dov’è.",
      switchSkin: "Se CTRL 27 è ancora selezionata nel gioco, passa alla skin predefinita nelle Preferenze.",
    },
    appUpdateFailed: (reason: string) =>
      `L’aggiornamento dell’app non è stato installato (${reason}). Riprova, oppure scarica l’ultima versione da GitHub.`,
    installAnyway: {
      title: "Installare comunque?",
      body: (version: string) =>
        `Questi file del gioco non corrispondono a nessuna build del gioco per cui è stata creata CTRL 27 ${version}. Probabilmente il gioco si è aggiornato, oppure un’altra mod li ha modificati.`,
      risk: "Sostituirli con bundle creati per un’altra build del gioco può impedire al gioco di avviarsi. Prima viene fatto un backup di ogni file, e Ripristina i bundle originali nelle Impostazioni li rimette al loro posto.",
      safer: "È più sicuro aspettare la prossima versione di CTRL 27.",
      confirm: "Installa comunque",
    },
    restore: {
      title: "Ripristinare i bundle originali?",
      body: "I bundle del gioco vengono ricopiati dal backup. La cartella della skin resta, ma CTRL 27 non si vedrà bene senza i suoi bundle. Puoi installarla di nuovo in qualsiasi momento.",
      confirm: "Ripristina",
    },
    uninstall: {
      title: "Disinstallare CTRL 27?",
      body: "I bundle originali vengono ripristinati e i file della skin installati da questa app vengono rimossi. I tuoi salvataggi e le altre skin non vengono toccati.",
      switchFirst: "Se CTRL 27 è selezionata, prima passa alla skin predefinita nelle Preferenze del gioco.",
      confirm: "Disinstalla",
    },
    verifying: {
      title: "Steam sta verificando i file del gioco",
      body: "Steam mostra il proprio avanzamento e scarica tutto ciò che manca o è cambiato. Può richiedere qualche minuto.",
      next: "Quando Steam ha finito, torna qui e scegli Controlla di nuovo nella Home.",
    },
    steamFailed: "Impossibile contattare Steam",
    verify: {
      title: "Verificare i file del gioco con Steam?",
      body: "Steam controlla ogni file di Football Manager 27 e scarica copie nuove di quelli mancanti o modificati.",
      withCtrl:
        "Questo include i bundle di CTRL 27, che Steam sostituisce con gli originali del gioco. Dopo, installa di nuovo CTRL 27 da qui.",
      withoutCtrl: "Vengono annullate anche le modifiche fatte da altre mod ai file del gioco.",
      untouched: "I tuoi salvataggi, la cartella skins e i backup non vengono toccati.",
      confirm: "Verifica con Steam",
    },
    badFolder: "Questa cartella non va bene",
    badFile: "Questo file non va bene",
    openFailed: "Impossibile aprire la cartella",
    trophiesFailed: "I trofei non sono stati configurati",
    undoFailed: "La configurazione dei trofei non è stata annullata",
    trophiesDone: {
      title: (count: number) => `${n(count)} ${count === 1 ? "trofeo configurato" : "trofei configurati"}`,
      renamed: (count: number) =>
        count === 1
          ? `${n(count)} immagine rinominata in <id>_trophy.png, e config.xml la associa per CTRL 27.`
          : `${n(count)} immagini rinominate in <id>_trophy.png, e config.xml le associa per CTRL 27.`,
      alreadyNamed: "Le immagini avevano già i nomi giusti. config.xml le associa per CTRL 27.",
      unmatched: (count: number) =>
        count === 1
          ? "1 immagine non è stata associata a nessuna competizione, quindi non è stata toccata."
          : `${n(count)} immagini non sono state associate a nessuna competizione, quindi non sono state toccate.`,
      reload: "Se Football Manager 27 è aperto, usa Ricarica skin o riavvia il gioco per vederli.",
    },
    installPack: {
      title: "Installare questo pacchetto trofei?",
      found: (count: number) =>
        `${n(count)} ${count === 1 ? "trofeo trovato" : "trofei trovati"}. Le immagini vengono copiate in graphics/trophy nella cartella dei dati utente, rinominate in <id>_trophy.png e associate in config.xml per CTRL 27.`,
      body: "Le sue immagini vengono copiate in graphics/trophy nella cartella dei dati utente, rinominate in <id>_trophy.png e associate in config.xml per CTRL 27.",
      kept: "Le immagini già presenti vengono mantenute, a meno che il pacchetto non ne abbia una più recente per la stessa competizione.",
      confirm: "Installa",
    },
    setUp: {
      title: "Configurare questa cartella?",
      found: (count: number) => `${n(count)} ${count === 1 ? "trofeo trovato" : "trofei trovati"}.`,
      rename: (count: number) =>
        count === 1
          ? "1 immagine viene rinominata in <id>_trophy.png dove si trova, e config.xml viene riscritto con le associazioni per CTRL 27."
          : `${n(count)} immagini vengono rinominate in <id>_trophy.png dove si trovano, e config.xml viene riscritto con le associazioni per CTRL 27.`,
      rewrite: "config.xml viene riscritto con le associazioni per CTRL 27.",
      undoable: "Il config.xml originale resta accanto a quello nuovo, e Annulla rimette la cartella com’era.",
      badNameBody:
        "Football Manager 27 non mostra i trofei di una cartella con quel nome. Prima rinominala in trophy, poi sceglila di nuovo.",
      confirm: "Configura",
    },
    undo: {
      title: "Annullare la configurazione dei trofei?",
      body: "Le immagini riprendono i nomi originali e viene ripristinato il config.xml originale. Nessuna immagine viene rimossa. CTRL 27 mostra il suo trofeo incluso finché la cartella non viene configurata di nuovo.",
      confirm: "Annulla",
      doneTitle: "La cartella dei trofei è tornata com’era",
      renamed: (count: number) =>
        `${n(count)} ${count === 1 ? "immagine riportata al nome originale" : "immagini riportate al nome originale"}`,
      configRestored: ", e il config.xml originale è stato ripristinato.",
      end: ".",
    },
    noTrophies: {
      title: "Nessun trofeo trovato qui",
      body: "Un pacchetto trofei ha immagini PNG con l’ID della competizione come nome, come 11.png, oppure un config.xml che le associa alle competizioni.",
    },
    alreadySetUp: {
      title: "Questa cartella è già configurata",
      body: (count: number) =>
        count === 1
          ? `${n(count)} trofeo ha già il nome giusto ed è associato per CTRL 27. Non c’è nulla da fare.`
          : `${n(count)} trofei hanno già il nome giusto e sono associati per CTRL 27. Non c’è nulla da fare.`,
      badNameBody:
        "Football Manager 27 non mostra i trofei di una cartella con quel nome. Chiudi il gioco, poi rinominala in trophy.",
    },
  },

  engine: {
    network: (reason: string) =>
      `Impossibile raggiungere il server delle versioni (${reason}). Controlla la connessione e riprova.`,
    signature: (reason: string) =>
      `Il manifest della versione non ha superato il controllo della firma (${reason}). Non è stato modificato nulla. Riprova più tardi.`,
    manifest: (reason: string) =>
      `Il manifest della versione non è valido (${reason}). Non è stato modificato nulla. Riprova più tardi.`,
    hashMismatch: (name: string) =>
      `${name} non corrisponde al checksum previsto. Non è stato modificato nulla. Riprova.`,
    gameRunning: "Football Manager 27 è aperto. Chiudi il gioco e riprova.",
    notWritable: (path: string, hint: string) => `CTRL Companion non può scrivere in ${path}. ${hint}`,
    hintGamePass:
      "Game Pass tiene bloccata questa cartella, quindi CTRL Companion non può modificarla. Usa invece i passaggi manuali nel README.",
    hintAdmin: "Riavvia CTRL Companion come amministratore e riprova.",
    hintMac: "Apri Impostazioni di Sistema > Privacy e sicurezza > Gestione app, consenti CTRL Companion, poi riprova.",
    hintDefender:
      "Sicurezza di Windows la blocca con l’accesso alle cartelle controllato. Apri Sicurezza di Windows > Protezione da virus e minacce > Gestisci protezione ransomware > Consenti app tramite accesso alle cartelle controllato, aggiungi CTRL Companion, poi riprova.",
    hintFolder:
      "Un antivirus o la protezione ransomware potrebbe bloccarla. Consenti lì CTRL Companion oppure scegli un’altra cartella nelle Impostazioni.",
    blocked: (count: number) =>
      count === 1
        ? "1 file del gioco non corrisponde a nessuna build del gioco supportata. Il gioco si è aggiornato, oppure un’altra mod l’ha modificato."
        : `${n(count)} file del gioco non corrispondono a nessuna build del gioco supportata. Il gioco si è aggiornato, oppure un’altra mod li ha modificati.`,
    missingGameFiles: (count: number) =>
      count === 1
        ? "Manca 1 file del gioco. In Steam, usa Verifica integrità dei file di gioco, poi riprova."
        : `Mancano ${n(count)} file del gioco. In Steam, usa Verifica integrità dei file di gioco, poi riprova.`,
    cancelled: "Annullato. Non è stato modificato nulla.",
    noGame: "Football Manager 27 non è stato trovato. Scegli la cartella del gioco nelle Impostazioni.",
    noUserDir: "La cartella dei dati utente di Football Manager 27 non è stata trovata. Sceglila nelle Impostazioni.",
    appTooOld: (required: string, running: string) =>
      `Questa versione richiede CTRL Companion ${required} o successiva. Tu hai la ${running}. Prima aggiorna l’app.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 è alla ${game}, e questa versione richiede la ${required} o successiva. Non è stato modificato nulla. Aggiorna il gioco, poi riprova.`,
    platformNotReleased: (platform: string) => `Questa versione non ha ancora bundle per ${platform}.`,
    noRelease: "Non sono ancora state caricate informazioni sulla versione. Controlla la connessione e riprova.",
  },
};

export default it;
