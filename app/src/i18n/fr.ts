import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("fr");

const fr: Strings = {
  update: {
    title: "Mettre à jour CTRL Companion",
    restart: "CTRL Companion redémarrera automatiquement après la mise à jour.",
    notes: "Nouveautés",
    later: "Plus tard",
    now: "Mettre à jour",
  },
  preview: {
    title: "Vérifier les modifications",
    download: "Téléchargement",
    space: "Espace supplémentaire estimé",
    show: "Voir les fichiers",
    hide: "Masquer les fichiers",
    replace: "Fichiers du jeu à remplacer",
    backups: "Nouvelles sauvegardes",
    backup: "Sauvegarder avant",
    unknown: "Non reconnu",
    installSkin: "Installer le dossier du thème CTRL 27",
    updateSkin: "Mettre à jour le dossier du thème CTRL 27",
    repairSkin: "Réparer le dossier du thème CTRL 27",
    changed: "Le plan d’installation a changé. Vérifiez les détails et réessayez.",
  },
  tools: {
    play: "Jouer à Football Manager 27",
    launching: "Ouverture de Steam…",
    copy: "Copier le diagnostic",
    copied: "Diagnostic copié",
    copyManually: "Sélectionnez et copiez ce rapport",
    privacy: "Versions, état de l’installation et codes d’erreur récents, sans chemins ni journaux.",
    remaining: (time: string) => `Encore environ ${time}`,
    space: (mb: string, path: string) => `Libérez au moins ${mb} Mo sur le disque contenant ${path} et réessayez.`,
    launchFailed: "Impossible de lancer Football Manager 27. Ouvrez Steam et réessayez.",
    busy: "Une tâche est en cours. Attendez la fin.",
  },
  nav: {
    sections: "Sections",
    home: "Accueil",
    changelog: "Journal",
    extras: "Extras",
    settings: "Paramètres",
    minimise: "Réduire",
    maximise: "Agrandir",
    restore: "Restaurer",
    close: "Fermer",
  },

  common: {
    cancel: "Annuler",
    done: "Terminé",
    checkAgain: "Vérifier à nouveau",
    tryAgain: "Réessayer",
    change: "Modifier",
    chooseFolder: "Choisir un dossier",
    notFound: "Introuvable",
    unknown: "Inconnu",
    none: "Aucun",
    dismiss: "Ignorer",
    verifyGameFiles: "Vérifier les fichiers du jeu",
    updateTheApp: "Mettre à jour l’application",
    openManualSteps: "Ouvrir les étapes manuelles",
    troubleshooting: "Dépannage",
    or: (items: string[]) =>
      items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ou ${items[items.length - 1]}`,
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Choisi par vous",
  },

  tasks: {
    install: "Installation de CTRL 27",
    restore: "Restauration des bundles d’origine",
    uninstall: "Désinstallation de CTRL 27",
    appUpdate: "Mise à jour de CTRL Companion",
    trophies: "Configuration des trophées",
    trophyUndo: "Annulation de la configuration des trophées",
  },

  progress: {
    gettingReady: "Préparation",
    cancelling: "Annulation",
    details: "Détails",
    hideDetails: "Masquer les détails",
    almostDone: "Presque terminé. Gardez l’application ouverte.",
    nothingLogged: "Rien dans le journal pour l’instant.",
    downloadingApp: "Téléchargement de l’application",
    restarting: "Redémarrage",
    steps: {
      checking: "Vérification des fichiers du jeu",
      downloading: "Téléchargement",
      backingUp: "Sauvegarde des bundles d’origine",
      staging: "Préparation des fichiers",
      swapping: "Installation",
      finishing: "Finalisation",
      restoring: "Restauration des bundles d’origine",
      copying: "Copie des images de trophées",
      configuring: "Configuration des trophées",
    },
  },

  home: {
    checking: "Vérification de vos fichiers du jeu",
    yourLauncher: "votre launcher",
    installAnyway: "Installer quand même",
    viewChangelog: "Voir le journal des modifications",
    failed: "Ça n’a pas fonctionné",
    restartAsAdmin: "Redémarrer en tant qu’administrateur",
    openWindowsSecurity: "Ouvrir Sécurité Windows",
    howToVerify: "Comment vérifier les fichiers du jeu",

    facts: {
      installed: "Installée",
      latest: "Dernière",
      gameVersion: "Version du jeu",
      game: "Jeu",
      gameFrom: (store: string) => `Jeu, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Non installé",
      headline: (version: string) => `Installer CTRL 27 ${version}`,
      body: (size: string) =>
        `Télécharge ${size}. Les bundles d’origine du jeu sont d’abord sauvegardés, et un clic suffit pour les remettre.`,
      button: "Installer",
    },
    updateAvailable: {
      status: "Mise à jour disponible",
      headline: (version: string) => `CTRL 27 ${version} est prêt`,
      body: (size: string) => `Télécharge ${size}. Seuls les fichiers modifiés sont remplacés.`,
      button: (version: string) => `Mettre à jour vers ${version}`,
    },
    repair: {
      status: "Réparation nécessaire",
      headline: "Certains fichiers ont changé",
      body: (count: number, version: string, size: string) =>
        count <= 1
          ? `${n(count)} élément ne correspond plus à CTRL 27 ${version}. La réparation télécharge ${size} et le remet en ordre.`
          : `${n(count)} éléments ne correspondent plus à CTRL 27 ${version}. La réparation télécharge ${size} et les remet en ordre.`,
      button: "Réparer",
    },
    upToDate: {
      status: "À jour",
      headline: (version: string) => `CTRL 27 ${version} est installé`,
      body: "Ouvrez Football Manager 27, allez dans les Préférences et choisissez CTRL 27 comme skin.",
      button: "À jour",
    },
    missingFiles: {
      status: "Fichiers du jeu manquants",
      headline: "Des fichiers du jeu manquent",
      body: (count: number, fix: string) =>
        count <= 1
          ? `${n(count)} bundle est introuvable dans le dossier du jeu. ${fix}, puis vérifiez à nouveau.`
          : `${n(count)} bundles sont introuvables dans le dossier du jeu. ${fix}, puis vérifiez à nouveau.`,
      fixSteam: "Vérifiez les fichiers du jeu avec Steam",
      fixLauncher: (launcher: string) => `Vérifiez ou réparez le jeu dans ${launcher}`,
    },
    filesChanged: {
      status: "Fichiers du jeu modifiés",
      headline: "Des fichiers du jeu ne correspondent pas",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        count <= 1
          ? `Votre jeu est en version ${gameVersion}, prise en charge par CTRL 27 ${version}, mais ${n(count)} bundle n’est pas celui d’origine. Un autre mod l’a peut-être modifié. Dans ${launcher}, vérifiez les fichiers du jeu, puis vérifiez à nouveau ici.`
          : `Votre jeu est en version ${gameVersion}, prise en charge par CTRL 27 ${version}, mais ${n(count)} bundles ne sont pas ceux d’origine. Un autre mod les a peut-être modifiés. Dans ${launcher}, vérifiez les fichiers du jeu, puis vérifiez à nouveau ici.`,
    },
    waiting: {
      status: "En attente d’une mise à jour de CTRL",
      headline: (gameVersion: string) => `Football Manager est maintenant en version ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} a été conçu pour la version ${builds}, et ses bundles ont besoin d’une mise à jour pour la version ${gameVersion}. D’ici là, le skin ne s’affichera pas correctement. Cette application proposera la mise à jour dès sa sortie.`,
      headlineUnknown: "Le jeu a été mis à jour",
      bodyUnknown:
        "Les bundles de CTRL 27 ont besoin d’une nouvelle version pour cette version du jeu. D’ici là, le skin ne s’affichera pas correctement. Cette application proposera la mise à jour dès sa sortie.",
    },
    gameTooOld: {
      status: "Mise à jour du jeu nécessaire",
      headline: (builds: string) => `Mettez Football Manager à jour vers la version ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Votre jeu est en version ${gameVersion}. CTRL 27 ${version} a besoin de la version ${builds} et ne fonctionne pas sur les versions antérieures, il ne peut donc pas encore être installé. Mettez le jeu à jour dans ${launcher}, puis vérifiez à nouveau.`,
    },
    noManifest: {
      status: "Hors ligne",
      headline: "Les informations de version ne sont pas disponibles",
      body: "Vérifiez votre connexion et réessayez.",
    },
    appUpdateRequired: {
      status: "Mise à jour de l’application nécessaire",
      headline: "Mettez d’abord CTRL Companion à jour",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} nécessite CTRL Companion ${minApp} ou plus récent. Vous avez la version ${running}.`,
      button: (version: string) => `Mettre l’application à jour vers ${version}`,
    },
    platformNotReleased: {
      status: "Pas encore disponible",
      headlineMac: "Pas encore de bundles pour macOS",
      headlineWin: "Pas encore de bundles pour Windows",
      body: (version: string) =>
        `CTRL 27 ${version} n’a pas été publié pour cette plateforme. Vérifiez à nouveau après la prochaine version.`,
    },

    gameRunning: {
      title: "Football Manager 27 est ouvert",
      body: "Fermez le jeu avant d’installer. Les fichiers ne peuvent pas être remplacés tant qu’il est ouvert.",
    },
    recovered: {
      title: "Une installation précédente n’a pas abouti",
      body: "Les fichiers d’origine ont été remis en place, le jeu est donc comme avant. Vous pouvez recommencer.",
    },
    gamePass: {
      title: "Cela ressemble à une installation Game Pass",
      body: "Game Pass verrouille souvent le dossier du jeu. Si l’installation ne peut pas y écrire, suivez les étapes manuelles.",
    },
    devCopy:
      "Le dossier du skin est une copie de travail git : l’application n’y touche pas et ne gère que les bundles.",
    stale: "Vous êtes hors ligne. Voici les dernières informations de version enregistrées par l’application.",
    appUpdate: (version: string) => `CTRL Companion ${version} est disponible`,

    untested: {
      title: (gameVersion: string) => `Non testé avec Football Manager ${gameVersion}`,
      release: (version: string, builds: string) =>
        `CTRL 27 ${version} a été conçu pour Football Manager ${builds}.`,
      installed:
        "Les fichiers installés correspondent toujours, le skin peut donc fonctionner tel quel. Si des écrans s’affichent mal, restaurez les fichiers d’origine dans les Paramètres et attendez la prochaine version de CTRL.",
      notInstalled:
        "Les fichiers du jeu qu’il remplace sont identiques dans votre version, il peut donc être installé, mais il n’a pas été testé dessus. Si des écrans s’affichent mal, un clic dans les Paramètres remet les originaux.",
    },
  },

  firstRun: {
    title: "Trouvez votre jeu",
    several:
      "Plusieurs installations de Football Manager 27 ont été trouvées. Choisissez celle où installer CTRL 27.",
    notFound:
      "Football Manager 27 est introuvable aux emplacements habituels. Choisissez le dossier où il est installé.",
    oneMore: "Le jeu a été trouvé. Il manque encore un dossier.",
    gameFolder: "Dossier du jeu",
    useThis: "Utiliser celui-ci",
    pickMac: "Choisissez l’application Football Manager 27, ou le dossier qui la contient.",
    pickWin: "Choisissez le dossier qui contient fm.exe. Dans Steam : Gérer, puis Parcourir les fichiers locaux.",
    userFolder: "Dossier de données utilisateur",
    userHelp:
      "C’est le dossier qui contient vos parties sauvegardées, vos skins et vos graphismes. Si vous n’avez pas encore lancé le jeu, lancez-le une fois pour que le dossier soit créé.",
  },

  changelog: {
    title: "Journal des modifications",
    openOnGitHub: "Ouvrir la version sur GitHub",
    emptyTitle: "Pas encore de notes de version",
    emptyBody:
      "Les notes de version s’affichent ici une fois que l’application a chargé les informations de la dernière version.",
    installed: "Installée",
    latest: "Dernière",
  },

  extras: {
    title: "Extras",
    trophies: "Trophées",
    intro:
      "CTRL 27 affiche le trophée de chaque compétition si vous avez un pack de trophées. Sans pack, il affiche un trophée intégré.",
    noUserDirTitle: "Le dossier de données utilisateur n’est pas encore connu",
    noUserDirBody:
      "Les trophées vont dans son dossier graphics. Choisissez d’abord le dossier de données utilisateur dans les Paramètres.",
    yourPack: "Votre pack de trophées",
    openFolder: "Ouvrir le dossier des trophées",
    undo: "Annuler",
    setUp: "Configurer",
    noPack: "Pas encore de pack de trophées. Suivez les étapes ci-dessous pour en ajouter un.",
    badNameTitle: "Un dossier nommé trophies ne fonctionne pas dans le jeu",
    badNameBody:
      "Football Manager 27 n’affiche pas les trophées d’un dossier portant ce nom. Fermez le jeu, puis renommez le dossier en trophy, ou réinstallez le pack ci-dessous et supprimez l’ancien dossier.",
    updatePack: "Mettre à jour ou remplacer le pack",
    addPack: "Ajouter un pack",
    downloadPack: "Télécharger le Trophies Megapack de sortitoutsi",
    recommended: "Recommandé",
    otherPacks:
      "Les autres packs fonctionnent aussi si leurs images portent l’ID de la compétition ou sont associées dans un config.xml.",
    getPack: "Récupérez le pack",
    installZip: "Installez le ZIP",
    installZipBody: "Ses images sont copiées dans graphics/trophy, renommées et associées pour CTRL 27.",
    chooseZip: "Choisir le ZIP",
    ownFolder: "Vous avez extrait un pack vous-même, ou vous avez déjà un dossier trophy dans graphics ?",
    useFolder: "Utiliser un dossier",
    states: {
      ready: "Prêt",
      needsSetup: "À configurer",
      empty: "Vide",
      missing: "Non installé",
    },
    noImages: "Aucune image de trophée trouvée",
    trophyCount: (count: number) => `${n(count)} ${count <= 1 ? "trophée" : "trophées"}`,
    unmatched: (count: number) => `${n(count)} ${count <= 1 ? "non associé" : "non associés"}`,
  },

  settings: {
    title: "Paramètres",
    folders: "Dossiers",
    gameFolder: "Dossier du jeu",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, version ${version}` : store),
    openGameFolder: "Ouvrir le dossier du jeu",
    userFolder: "Dossier de données utilisateur",
    userDetail: "CTRL 27 va dans son dossier skins",
    openUserFolder: "Ouvrir le dossier de données utilisateur",
    backups: "Sauvegardes",
    originalBundles: "Bundles d’origine",
    backupSize: (files: number, size: string) => `${n(files)} ${files <= 1 ? "fichier" : "fichiers"}, ${size}`,
    nothingBackedUp: "Rien n’est encore sauvegardé",
    openBackupFolder: "Ouvrir le dossier de sauvegarde",
    restoreTitle: "Restaurer les bundles d’origine",
    restoreBody:
      "Remet les bundles du jeu en place et garde le dossier du skin. Un fichier que le jeu a déjà remplacé n’est pas touché.",
    restore: "Restaurer",
    verifyTitle: "Vérifier les fichiers du jeu avec Steam",
    verifyBody:
      "Steam remplace tout fichier du jeu manquant ou modifié, y compris les bundles de CTRL 27. Utilisez-le quand le jeu ne se charge plus ou que des fichiers sont signalés comme modifiés.",
    verify: "Vérifier",
    uninstallTitle: "Désinstaller CTRL 27",
    uninstallBody:
      "Restaure les bundles d’origine et supprime les fichiers du skin installés par cette application. Rien d’autre n’est supprimé.",
    uninstall: "Désinstaller",
    closeGame: "Fermez Football Manager 27 pour restaurer ou désinstaller.",
    app: "Application",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `La version ${version} est disponible.`,
    appChecks:
      "L’application recherche une nouvelle version à chaque ouverture. Rien ne s’installe sans que vous appuyiez sur un bouton.",
    latestVersion: "Vous avez la dernière version.",
    checkFailed:
      "Impossible de rechercher une mise à jour de l’application. Vérifiez votre connexion et réessayez.",
    checking: "Vérification",
    checkForUpdates: "Rechercher des mises à jour",
    language: "Langue",
    languageBody: "La langue de l’application. Les notes de version et le journal restent en anglais.",
    logs: "Journaux",
    logsBody:
      "Un fichier texte qui retrace ce que l’application a fait. Joignez-le quand vous signalez un problème. Il contient des chemins de fichiers et rien d’autre vous concernant.",
    openLogFolder: "Ouvrir le dossier des journaux",
    privacy:
      "CTRL Companion se connecte uniquement à GitHub, pour lire la liste des versions et télécharger les fichiers. Il n’envoie aucune donnée vous concernant. Polices : Big Shoulders et Geist, sous licence SIL Open Font License.",
  },

  pickers: {
    gameFolder: "Choisissez le dossier de Football Manager 27",
    userFolder: "Choisissez le dossier de données utilisateur de Football Manager 27",
    trophyPack: "Choisissez un pack de trophées",
    trophyFolder: "Choisissez un dossier de trophées",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} est installé`,
      replaced: (count: number) =>
        count <= 1 ? `${n(count)} bundle remplacé` : `${n(count)} bundles remplacés`,
      noneReplaced: "Aucun bundle n’avait besoin d’être remplacé",
      skinUpdated: ", et le dossier du skin est à jour.",
      end: ".",
      next: "Ouvrez Football Manager 27, allez dans les Préférences et choisissez CTRL 27 comme skin.",
      devCopy: "Le dossier du skin est une copie de travail git, il n’a donc pas été touché.",
    },
    restored: {
      titleUninstalled: "CTRL 27 est désinstallé",
      titleRestored: "Bundles d’origine restaurés",
      restored: (count: number) =>
        count <= 1
          ? `${n(count)} bundle restauré depuis la sauvegarde.`
          : `${n(count)} bundles restaurés depuis la sauvegarde.`,
      noneRestored: "Aucun bundle n’avait besoin d’être restauré.",
      skinFilesRemoved: (count: number) =>
        count <= 1 ? `${n(count)} fichier du skin supprimé.` : `${n(count)} fichiers du skin supprimés.`,
      leftAlone: (count: number) =>
        count <= 1
          ? `${n(count)} fichier avait déjà été remplacé par le jeu, il n’a donc pas été touché.`
          : `${n(count)} fichiers avaient déjà été remplacés par le jeu, ils n’ont donc pas été touchés.`,
      missingBackup:
        "Il n’y a pas de sauvegarde pour les fichiers ci-dessous. Dans Steam, faites un clic droit sur Football Manager 27, puis choisissez Propriétés, Fichiers installés, Vérifier l’intégrité des fichiers du jeu pour les restaurer.",
      skinLeftAlone: "Le dossier du skin n’a pas été installé par cette application, il a donc été laissé en place.",
      switchSkin:
        "Si CTRL 27 est toujours sélectionné dans le jeu, revenez au skin par défaut dans les Préférences.",
    },
    appUpdateFailed: (reason: string) =>
      `La mise à jour de l’application ne s’est pas installée (${reason}). Réessayez, ou téléchargez la dernière version sur GitHub.`,
    installAnyway: {
      title: "Installer quand même ?",
      body: (version: string) =>
        `Ces fichiers du jeu ne correspondent à aucune version du jeu pour laquelle CTRL 27 ${version} a été conçu. Le jeu a sans doute été mis à jour, ou un autre mod les a modifiés.`,
      risk: "Les remplacer par des bundles conçus pour une autre version du jeu peut empêcher le jeu de se charger. Chaque fichier est d’abord sauvegardé, et Restaurer les bundles d’origine dans les Paramètres les remet en place.",
      safer: "Il est plus sûr d’attendre la prochaine version de CTRL 27.",
      confirm: "Installer quand même",
    },
    restore: {
      title: "Restaurer les bundles d’origine ?",
      body: "Les bundles du jeu sont recopiés depuis la sauvegarde. Le dossier du skin reste, mais CTRL 27 ne s’affichera pas correctement sans ses bundles. Vous pouvez le réinstaller à tout moment.",
      confirm: "Restaurer",
    },
    uninstall: {
      title: "Désinstaller CTRL 27 ?",
      body: "Les bundles d’origine sont restaurés et les fichiers du skin installés par cette application sont supprimés. Vos parties sauvegardées et vos autres skins ne sont pas touchés.",
      switchFirst:
        "Si CTRL 27 est sélectionné, revenez d’abord au skin par défaut dans les Préférences du jeu.",
      confirm: "Désinstaller",
    },
    verifying: {
      title: "Steam vérifie les fichiers du jeu",
      body: "Steam affiche sa propre progression et télécharge tout ce qui manque ou a été modifié. Cela peut prendre quelques minutes.",
      next: "Quand Steam a terminé, revenez ici et choisissez Vérifier à nouveau dans Accueil.",
    },
    steamFailed: "Impossible de contacter Steam",
    verify: {
      title: "Vérifier les fichiers du jeu avec Steam ?",
      body: "Steam vérifie chaque fichier de Football Manager 27 et télécharge une copie neuve de ceux qui manquent ou ont été modifiés.",
      withCtrl:
        "Cela inclut les bundles de CTRL 27, que Steam remplace par les originaux du jeu. Réinstallez ensuite CTRL 27 ici.",
      withoutCtrl: "Les modifications apportées aux fichiers du jeu par d’autres mods sont aussi annulées.",
      untouched: "Vos parties sauvegardées, votre dossier skins et vos sauvegardes ne sont pas touchés.",
      confirm: "Vérifier avec Steam",
    },
    badFolder: "Ce dossier ne convient pas",
    badFile: "Ce fichier ne convient pas",
    openFailed: "Impossible d’ouvrir le dossier",
    trophiesFailed: "Les trophées n’ont pas été configurés",
    undoFailed: "La configuration des trophées n’a pas été annulée",
    trophiesDone: {
      title: (count: number) =>
        count <= 1 ? `${n(count)} trophée est configuré` : `${n(count)} trophées sont configurés`,
      renamed: (count: number) =>
        count <= 1
          ? `${n(count)} image renommée en <id>_trophy.png, et config.xml l’associe pour CTRL 27.`
          : `${n(count)} images renommées en <id>_trophy.png, et config.xml les associe pour CTRL 27.`,
      alreadyNamed: "Les images avaient déjà les bons noms. config.xml les associe pour CTRL 27.",
      unmatched: (count: number) =>
        count <= 1
          ? `${n(count)} image n’a pu être associée à aucune compétition, elle n’a donc pas été touchée.`
          : `${n(count)} images n’ont pu être associées à aucune compétition, elles n’ont donc pas été touchées.`,
      reload:
        "Si Football Manager 27 est ouvert, utilisez Recharger le skin ou redémarrez le jeu pour les voir.",
    },
    installPack: {
      title: "Installer ce pack de trophées ?",
      found: (count: number) =>
        `${n(count)} ${count <= 1 ? "trophée trouvé" : "trophées trouvés"}. Les images sont copiées dans graphics/trophy, dans votre dossier de données utilisateur, renommées en <id>_trophy.png et associées dans config.xml pour CTRL 27.`,
      body: "Ses images sont copiées dans graphics/trophy, dans votre dossier de données utilisateur, renommées en <id>_trophy.png et associées dans config.xml pour CTRL 27.",
      kept: "Les images déjà présentes sont conservées, sauf si le pack en contient une plus récente pour la même compétition.",
      confirm: "Installer",
    },
    setUp: {
      title: "Configurer ce dossier ?",
      found: (count: number) => `${n(count)} ${count <= 1 ? "trophée trouvé" : "trophées trouvés"}.`,
      rename: (count: number) =>
        count <= 1
          ? `${n(count)} image est renommée en <id>_trophy.png sur place, et config.xml est réécrit pour les associer pour CTRL 27.`
          : `${n(count)} images sont renommées en <id>_trophy.png sur place, et config.xml est réécrit pour les associer pour CTRL 27.`,
      rewrite: "config.xml est réécrit pour les associer pour CTRL 27.",
      undoable:
        "Le config.xml d’origine est gardé à côté du nouveau, et Annuler remet le dossier comme il était.",
      badNameBody:
        "Football Manager 27 n’affiche pas les trophées d’un dossier portant ce nom. Renommez-le d’abord en trophy, puis choisissez-le à nouveau.",
      confirm: "Configurer",
    },
    undo: {
      title: "Annuler la configuration des trophées ?",
      body: "Les images retrouvent leur nom d’origine et le config.xml d’origine est restauré. Aucune image n’est supprimée. CTRL 27 affiche son trophée intégré jusqu’à ce que le dossier soit de nouveau configuré.",
      confirm: "Annuler la configuration",
      doneTitle: "Le dossier des trophées est revenu à son état d’origine",
      renamed: (count: number) =>
        count <= 1
          ? `${n(count)} image a retrouvé son nom`
          : `${n(count)} images ont retrouvé leur nom`,
      configRestored: ", et le config.xml d’origine a été restauré.",
      end: ".",
    },
    noTrophies: {
      title: "Aucun trophée trouvé à cet endroit",
      body: "Un pack de trophées contient des images PNG nommées d’après l’ID de la compétition, comme 11.png, ou un config.xml qui les associe aux compétitions.",
    },
    alreadySetUp: {
      title: "Ce dossier est déjà configuré",
      body: (count: number) =>
        count <= 1
          ? `${n(count)} trophée est déjà nommé et associé pour CTRL 27. Il n’y a rien à faire.`
          : `${n(count)} trophées sont déjà nommés et associés pour CTRL 27. Il n’y a rien à faire.`,
      badNameBody:
        "Football Manager 27 n’affiche pas les trophées d’un dossier portant ce nom. Fermez le jeu, puis renommez-le en trophy.",
    },
  },

  engine: {
    network: (reason: string) =>
      `Impossible de joindre le serveur des versions (${reason}). Vérifiez votre connexion et réessayez.`,
    signature: (reason: string) =>
      `Le manifeste de la version n’a pas passé la vérification de signature (${reason}). Rien n’a été modifié. Réessayez plus tard.`,
    manifest: (reason: string) =>
      `Le manifeste de la version n’est pas valide (${reason}). Rien n’a été modifié. Réessayez plus tard.`,
    hashMismatch: (name: string) =>
      `${name} ne correspond pas à la somme de contrôle attendue. Rien n’a été modifié. Réessayez.`,
    gameRunning: "Football Manager 27 est ouvert. Fermez le jeu et réessayez.",
    notWritable: (path: string, hint: string) => `CTRL Companion ne peut pas écrire dans ${path}. ${hint}`,
    hintGamePass:
      "Game Pass verrouille ce dossier, CTRL Companion ne peut donc pas le modifier. Suivez plutôt les étapes manuelles du README.",
    hintAdmin: "Redémarrez CTRL Companion en tant qu’administrateur et réessayez.",
    hintMac:
      "Ouvrez Réglages Système > Confidentialité et sécurité > Gestion des apps, autorisez CTRL Companion, puis réessayez.",
    hintDefender:
      "Sécurité Windows le bloque avec le dispositif d’accès contrôlé aux dossiers. Ouvrez Sécurité Windows > Protection contre les virus et menaces > Gérer la protection contre les ransomware > Autoriser une application via un dispositif d’accès contrôlé aux dossiers, ajoutez CTRL Companion, puis réessayez.",
    hintFolder:
      "Un antivirus ou une protection contre les ransomware le bloque peut-être. Autorisez-y CTRL Companion ou choisissez un autre dossier dans les Paramètres.",
    blocked: (count: number) =>
      count <= 1
        ? `${n(count)} fichier du jeu ne correspond à aucune version du jeu prise en charge. Le jeu a été mis à jour, ou un autre mod l’a modifié.`
        : `${n(count)} fichiers du jeu ne correspondent à aucune version du jeu prise en charge. Le jeu a été mis à jour, ou un autre mod les a modifiés.`,
    missingGameFiles: (count: number) =>
      count <= 1
        ? `${n(count)} fichier du jeu manque. Dans Steam, utilisez Vérifier l’intégrité des fichiers du jeu, puis réessayez.`
        : `${n(count)} fichiers du jeu manquent. Dans Steam, utilisez Vérifier l’intégrité des fichiers du jeu, puis réessayez.`,
    cancelled: "Annulé. Rien n’a été modifié.",
    noGame: "Football Manager 27 est introuvable. Choisissez le dossier du jeu dans les Paramètres.",
    noUserDir:
      "Le dossier de données utilisateur de Football Manager 27 est introuvable. Choisissez-le dans les Paramètres.",
    appTooOld: (required: string, running: string) =>
      `Cette version nécessite CTRL Companion ${required} ou plus récent. Vous avez la version ${running}. Mettez d’abord l’application à jour.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 est en version ${game}, et cette version de CTRL nécessite la version ${required} ou plus récente. Rien n’a été modifié. Mettez le jeu à jour, puis réessayez.`,
    platformNotReleased: (platform: string) => `Cette version n’a pas encore de bundles pour ${platform}.`,
    noRelease:
      "Aucune information de version n’est encore chargée. Vérifiez votre connexion et réessayez.",
  },
};

export default fr;
