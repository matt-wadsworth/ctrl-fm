import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("es");

const es: Strings = {
  update: {
    title: "Actualizar CTRL Companion",
    restart: "CTRL Companion se reiniciará automáticamente tras la actualización.",
    notes: "Novedades",
    later: "Más tarde",
    now: "Actualizar ahora",
  },
  preview: {
    title: "Revisar cambios",
    download: "Tamaño de descarga",
    space: "Espacio adicional estimado",
    show: "Ver archivos",
    hide: "Ocultar archivos",
    replace: "Archivos del juego que se reemplazarán",
    backups: "Copias nuevas",
    backup: "Guardar copia antes",
    unknown: "No reconocido",
    installSkin: "Instalar la carpeta de la skin CTRL 27",
    updateSkin: "Actualizar la carpeta de la skin CTRL 27",
    repairSkin: "Reparar la carpeta de la skin CTRL 27",
    changed: "El plan de instalación ha cambiado. Revisa los detalles e inténtalo de nuevo.",
  },
  tools: {
    play: "Jugar a Football Manager 27",
    launching: "Abriendo Steam…",
    copy: "Copiar diagnóstico",
    copied: "Diagnóstico copiado",
    copyManually: "Selecciona y copia este informe",
    privacy: "Incluye versiones, estado de instalación y códigos de error recientes. Sin rutas ni registros.",
    remaining: (time: string) => `Quedan unos ${time}`,
    space: (mb: string, path: string) => `Libera al menos ${mb} MB en la unidad que contiene ${path} e inténtalo de nuevo.`,
    launchFailed: "No se pudo iniciar Football Manager 27. Abre Steam e inténtalo de nuevo.",
    busy: "Hay otra tarea en curso. Espera a que termine.",
  },
  nav: {
    sections: "Secciones",
    home: "Inicio",
    changelog: "Cambios",
    extras: "Extras",
    settings: "Ajustes",
    minimise: "Minimizar",
    maximise: "Maximizar",
    restore: "Restaurar",
    close: "Cerrar",
  },

  common: {
    cancel: "Cancelar",
    done: "Hecho",
    checkAgain: "Comprobar de nuevo",
    tryAgain: "Reintentar",
    change: "Cambiar",
    chooseFolder: "Elegir carpeta",
    notFound: "No encontrado",
    unknown: "Desconocido",
    none: "Ninguno",
    dismiss: "Descartar",
    verifyGameFiles: "Verificar archivos del juego",
    updateTheApp: "Actualizar la aplicación",
    openManualSteps: "Abrir los pasos manuales",
    troubleshooting: "Solución de problemas",
    or: (items: string[]) =>
      items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} o ${items[items.length - 1]}`,
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Elegido por ti",
  },

  tasks: {
    install: "Instalando CTRL 27",
    restore: "Restaurando los bundles originales",
    uninstall: "Desinstalando CTRL 27",
    appUpdate: "Actualizando CTRL Companion",
    trophies: "Configurando los trofeos",
    trophyUndo: "Deshaciendo la configuración de trofeos",
  },

  progress: {
    gettingReady: "Preparando",
    cancelling: "Cancelando",
    details: "Detalles",
    hideDetails: "Ocultar detalles",
    almostDone: "Casi listo. No cierres la aplicación.",
    nothingLogged: "Aún no hay nada en el registro.",
    downloadingApp: "Descargando la aplicación",
    restarting: "Reiniciando",
    steps: {
      checking: "Comprobando los archivos del juego",
      downloading: "Descargando",
      backingUp: "Copiando los bundles originales",
      staging: "Preparando los archivos",
      swapping: "Instalando",
      finishing: "Terminando",
      restoring: "Restaurando los bundles originales",
      copying: "Copiando las imágenes de trofeos",
      configuring: "Configurando los trofeos",
    },
  },

  home: {
    checking: "Comprobando los archivos del juego",
    yourLauncher: "tu launcher",
    installAnyway: "Instalar de todos modos",
    viewChangelog: "Ver registro de cambios",
    failed: "No ha funcionado",
    restartAsAdmin: "Reiniciar como administrador",
    openWindowsSecurity: "Abrir Seguridad de Windows",
    howToVerify: "Cómo verificar los archivos del juego",

    facts: {
      installed: "Instalada",
      latest: "Última",
      gameVersion: "Versión del juego",
      game: "Juego",
      gameFrom: (store: string) => `Juego, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "No instalado",
      headline: (version: string) => `Instalar CTRL 27 ${version}`,
      body: (size: string) =>
        `Descarga ${size}. Antes se hace una copia de seguridad de los bundles originales del juego, y un clic los restaura.`,
      button: "Instalar",
    },
    updateAvailable: {
      status: "Actualización disponible",
      headline: (version: string) => `CTRL 27 ${version} está listo`,
      body: (size: string) => `Descarga ${size}. Solo se reemplazan los archivos que han cambiado.`,
      button: (version: string) => `Actualizar a ${version}`,
    },
    repair: {
      status: "Necesita reparación",
      headline: "Algunos archivos han cambiado",
      body: (count: number, version: string, size: string) =>
        count === 1
          ? `${n(count)} elemento ya no coincide con CTRL 27 ${version}. Reparar descarga ${size} y lo arregla.`
          : `${n(count)} elementos ya no coinciden con CTRL 27 ${version}. Reparar descarga ${size} y los arregla.`,
      button: "Reparar",
    },
    upToDate: {
      status: "Actualizado",
      headline: (version: string) => `CTRL 27 ${version} está instalado`,
      body: "Abre Football Manager 27, ve a Preferencias y elige CTRL 27 como skin.",
      button: "Actualizado",
    },
    missingFiles: {
      status: "Faltan archivos del juego",
      headline: "Faltan algunos archivos del juego",
      body: (count: number, fix: string) =>
        count === 1
          ? `No se encontró ${n(count)} bundle en la carpeta del juego. ${fix} y vuelve a comprobarlo.`
          : `No se encontraron ${n(count)} bundles en la carpeta del juego. ${fix} y vuelve a comprobarlo.`,
      fixSteam: "Verifica los archivos del juego con Steam",
      fixLauncher: (launcher: string) => `Verifica o repara el juego en ${launcher}`,
    },
    filesChanged: {
      status: "Archivos del juego modificados",
      headline: "Algunos archivos del juego no coinciden",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        count === 1
          ? `Tu juego está en la versión ${gameVersion}, compatible con CTRL 27 ${version}, pero ${n(count)} bundle no es el original del juego. Puede que otro mod lo haya cambiado. En ${launcher}, verifica los archivos del juego y vuelve a comprobarlo.`
          : `Tu juego está en la versión ${gameVersion}, compatible con CTRL 27 ${version}, pero ${n(count)} bundles no son los originales del juego. Puede que otro mod los haya cambiado. En ${launcher}, verifica los archivos del juego y vuelve a comprobarlo.`,
    },
    waiting: {
      status: "Esperando una actualización de CTRL",
      headline: (gameVersion: string) => `Football Manager ya está en la versión ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} se hizo para la versión ${builds}, y sus bundles necesitan una actualización para la ${gameVersion}. Hasta entonces, el skin no se verá bien. Esta aplicación te ofrecerá la actualización cuando se publique.`,
      headlineUnknown: "El juego se ha actualizado",
      bodyUnknown:
        "Los bundles de CTRL 27 necesitan una versión nueva para esta versión del juego. Hasta entonces, el skin no se verá bien. Esta aplicación te ofrecerá la actualización cuando se publique.",
    },
    gameTooOld: {
      status: "Hay que actualizar el juego",
      headline: (builds: string) => `Actualiza Football Manager a la versión ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Tu juego está en la versión ${gameVersion}. CTRL 27 ${version} necesita la versión ${builds} y no funciona en versiones anteriores, así que aún no se puede instalar. Actualiza el juego en ${launcher} y vuelve a comprobarlo.`,
    },
    noManifest: {
      status: "Sin conexión",
      headline: "La información de versiones no está disponible",
      body: "Comprueba tu conexión y vuelve a intentarlo.",
    },
    appUpdateRequired: {
      status: "Hay que actualizar la aplicación",
      headline: "Actualiza primero CTRL Companion",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} necesita CTRL Companion ${minApp} o posterior. Tienes la versión ${running}.`,
      button: (version: string) => `Actualizar la aplicación a ${version}`,
    },
    platformNotReleased: {
      status: "Aún no disponible",
      headlineMac: "Aún no hay bundles para macOS",
      headlineWin: "Aún no hay bundles para Windows",
      body: (version: string) =>
        `CTRL 27 ${version} no se ha publicado para esta plataforma. Vuelve a comprobarlo tras la próxima versión.`,
    },

    gameRunning: {
      title: "Football Manager 27 está abierto",
      body: "Cierra el juego antes de instalar. Los archivos no se pueden reemplazar mientras está abierto.",
    },
    recovered: {
      title: "Una instalación anterior no terminó",
      body: "Se restauraron los archivos originales, así que el juego está como estaba. Puedes empezar de nuevo.",
    },
    gamePass: {
      title: "Parece una instalación de Game Pass",
      body: "Game Pass suele mantener bloqueada la carpeta del juego. Si la instalación no puede escribir en ella, sigue los pasos manuales.",
    },
    devCopy:
      "La carpeta del skin es una copia de trabajo de git, así que la aplicación no la toca y solo gestiona los bundles.",
    stale: "No tienes conexión. Esta es la última información de versiones que guardó la aplicación.",
    appUpdate: (version: string) => `CTRL Companion ${version} está disponible`,

    untested: {
      title: (gameVersion: string) => `No probado con Football Manager ${gameVersion}`,
      release: (version: string, builds: string) => `CTRL 27 ${version} se hizo para Football Manager ${builds}.`,
      installed:
        "Los archivos instalados siguen coincidiendo, así que puede que el skin funcione tal cual. Si alguna pantalla se ve mal, restaura los archivos originales en Ajustes y espera a la próxima versión de CTRL.",
      notInstalled:
        "Los archivos del juego que reemplaza son iguales en tu versión, así que se puede instalar, pero no se ha probado con ella. Si alguna pantalla se ve mal, un clic en Ajustes restaura los originales.",
    },
  },

  firstRun: {
    title: "Encuentra tu juego",
    several: "Se encontró más de una instalación de Football Manager 27. Elige en cuál instalar CTRL 27.",
    notFound: "No se encontró Football Manager 27 en los lugares habituales. Elige la carpeta donde está instalado.",
    oneMore: "Se encontró el juego. Falta una carpeta más.",
    gameFolder: "Carpeta del juego",
    useThis: "Usar esta",
    pickMac: "Elige la aplicación Football Manager 27 o la carpeta que la contiene.",
    pickWin: "Elige la carpeta que contiene fm.exe. En Steam: Administrar y después Ver archivos locales.",
    userFolder: "Carpeta de datos de usuario",
    userHelp:
      "Es la carpeta que guarda tus partidas, skins y gráficos. Si aún no has iniciado el juego, inícialo una vez para que se cree la carpeta.",
  },

  changelog: {
    title: "Registro de cambios",
    openOnGitHub: "Abrir la versión en GitHub",
    emptyTitle: "Aún no hay notas de versión",
    emptyBody: "Las notas de versión aparecen aquí cuando la aplicación ha cargado la información de la última versión.",
    installed: "Instalada",
    latest: "Última",
  },

  extras: {
    title: "Extras",
    trophies: "Trofeos",
    intro:
      "CTRL 27 muestra el trofeo propio de cada competición si tienes un pack de trofeos. Si no, muestra un trofeo incluido en el skin.",
    noUserDirTitle: "Aún no se conoce la carpeta de datos de usuario",
    noUserDirBody: "Los trofeos van en su carpeta graphics. Primero elige la carpeta de datos de usuario en Ajustes.",
    yourPack: "Tu pack de trofeos",
    openFolder: "Abrir la carpeta de trofeos",
    undo: "Deshacer",
    setUp: "Configurar",
    noPack: "Aún no tienes un pack de trofeos. Sigue los pasos de abajo para añadir uno.",
    badNameTitle: "Una carpeta llamada trophies no funciona en el juego",
    badNameBody:
      "Football Manager 27 no muestra los trofeos de una carpeta con ese nombre. Cierra el juego y cambia el nombre de la carpeta a trophy, o vuelve a instalar el pack abajo y elimina la carpeta antigua.",
    updatePack: "Actualizar o reemplazar el pack",
    addPack: "Añadir un pack",
    downloadPack: "Descargar el Trophies Megapack de sortitoutsi",
    recommended: "Recomendado",
    otherPacks:
      "Otros packs también funcionan si sus imágenes llevan como nombre el ID de la competición o están asignadas en un config.xml.",
    getPack: "Consigue el pack",
    installZip: "Instala el ZIP",
    installZipBody: "Sus imágenes se copian a graphics/trophy, se renombran y se asignan para CTRL 27.",
    chooseZip: "Elegir ZIP",
    ownFolder: "¿Has extraído un pack tú mismo o ya tienes una carpeta de trofeos en graphics?",
    useFolder: "Usar una carpeta",
    states: {
      ready: "Listo",
      needsSetup: "Falta configurar",
      empty: "Vacío",
      missing: "No instalado",
    },
    noImages: "No se encontraron imágenes de trofeos",
    trophyCount: (count: number) => `${n(count)} ${count === 1 ? "trofeo" : "trofeos"}`,
    unmatched: (count: number) => `${n(count)} sin asignar`,
  },

  settings: {
    title: "Ajustes",
    folders: "Carpetas",
    gameFolder: "Carpeta del juego",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, versión ${version}` : store),
    openGameFolder: "Abrir la carpeta del juego",
    userFolder: "Carpeta de datos de usuario",
    userDetail: "CTRL 27 va en su carpeta skins",
    openUserFolder: "Abrir la carpeta de datos de usuario",
    backups: "Copias de seguridad",
    originalBundles: "Bundles originales",
    backupSize: (files: number, size: string) => `${n(files)} ${files === 1 ? "archivo" : "archivos"}, ${size}`,
    nothingBackedUp: "Aún no hay copia de seguridad",
    openBackupFolder: "Abrir la carpeta de copias de seguridad",
    restoreTitle: "Restaurar los bundles originales",
    restoreBody:
      "Vuelve a poner los bundles propios del juego y conserva la carpeta del skin. Si el juego ya ha reemplazado un archivo, no se toca.",
    restore: "Restaurar",
    verifyTitle: "Verificar los archivos del juego con Steam",
    verifyBody:
      "Steam reemplaza cualquier archivo del juego que falte o haya cambiado, incluidos los bundles de CTRL 27. Úsalo cuando el juego no cargue o se indique que hay archivos cambiados.",
    verify: "Verificar",
    uninstallTitle: "Desinstalar CTRL 27",
    uninstallBody:
      "Restaura los bundles originales y elimina los archivos del skin que instaló esta aplicación. No se elimina nada más.",
    uninstall: "Desinstalar",
    closeGame: "Cierra Football Manager 27 para restaurar o desinstalar.",
    app: "Aplicación",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `La versión ${version} está disponible.`,
    appChecks:
      "La aplicación busca una versión nueva cada vez que se abre. No se instala nada hasta que pulses un botón.",
    latestVersion: "Tienes la última versión.",
    checkFailed: "No se pudo buscar una actualización de la aplicación. Comprueba tu conexión y vuelve a intentarlo.",
    checking: "Comprobando",
    checkForUpdates: "Buscar actualizaciones",
    language: "Idioma",
    languageBody: "El idioma de la aplicación. Las notas de versión y el registro siguen en inglés.",
    logs: "Registros",
    logsBody:
      "Un registro en texto plano de lo que ha hecho la aplicación. Adjúntalo cuando informes de un problema. Contiene rutas de archivos y nada más sobre ti.",
    openLogFolder: "Abrir la carpeta de registros",
    privacy:
      "CTRL Companion solo se conecta a GitHub, para leer la lista de versiones y descargar archivos. No envía datos sobre ti. Fuentes: Big Shoulders y Geist, con licencia SIL Open Font License.",
  },

  pickers: {
    gameFolder: "Elige la carpeta de Football Manager 27",
    userFolder: "Elige la carpeta de datos de usuario de Football Manager 27",
    trophyPack: "Elige un pack de trofeos",
    trophyFolder: "Elige una carpeta de trofeos",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} está instalado`,
      replaced: (count: number) =>
        count === 1 ? `${n(count)} bundle reemplazado` : `${n(count)} bundles reemplazados`,
      noneReplaced: "No hizo falta reemplazar ningún bundle",
      skinUpdated: ", y la carpeta del skin está al día.",
      end: ".",
      next: "Abre Football Manager 27, ve a Preferencias y elige CTRL 27 como skin.",
      devCopy: "La carpeta del skin es una copia de trabajo de git, así que no se ha tocado.",
    },
    restored: {
      titleUninstalled: "CTRL 27 se ha desinstalado",
      titleRestored: "Bundles originales restaurados",
      restored: (count: number) =>
        count === 1
          ? `${n(count)} bundle restaurado desde la copia de seguridad.`
          : `${n(count)} bundles restaurados desde la copia de seguridad.`,
      noneRestored: "No hizo falta restaurar ningún bundle.",
      skinFilesRemoved: (count: number) =>
        count === 1 ? `${n(count)} archivo del skin eliminado.` : `${n(count)} archivos del skin eliminados.`,
      leftAlone: (count: number) =>
        count === 1
          ? "El juego ya había reemplazado 1 archivo, así que no se ha tocado."
          : `El juego ya había reemplazado ${n(count)} archivos, así que no se han tocado.`,
      missingBackup:
        "No hay copia de seguridad de los archivos de abajo. En Steam, haz clic derecho en Football Manager 27 y elige Propiedades, Archivos instalados, Verificar integridad de los archivos del juego para restaurarlos.",
      skinLeftAlone: "Esta aplicación no instaló la carpeta del skin, así que se ha dejado donde está.",
      switchSkin: "Si CTRL 27 sigue seleccionado en el juego, vuelve al skin predeterminado en Preferencias.",
    },
    appUpdateFailed: (reason: string) =>
      `La actualización de la aplicación no se instaló (${reason}). Vuelve a intentarlo o descarga la última versión desde GitHub.`,
    installAnyway: {
      title: "¿Instalar de todos modos?",
      body: (version: string) =>
        `Estos archivos del juego no coinciden con ninguna versión del juego para la que se hizo CTRL 27 ${version}. Probablemente el juego se ha actualizado, u otro mod los ha cambiado.`,
      risk: "Reemplazarlos por bundles hechos para otra versión del juego puede impedir que el juego cargue. Antes se hace una copia de seguridad de cada archivo, y Restaurar los bundles originales en Ajustes los vuelve a poner.",
      safer: "Es más seguro esperar a la próxima versión de CTRL 27.",
      confirm: "Instalar de todos modos",
    },
    restore: {
      title: "¿Restaurar los bundles originales?",
      body: "Los bundles propios del juego se copian desde la copia de seguridad. La carpeta del skin se queda, pero CTRL 27 no se verá bien sin sus bundles. Puedes volver a instalarlo cuando quieras.",
      confirm: "Restaurar",
    },
    uninstall: {
      title: "¿Desinstalar CTRL 27?",
      body: "Se restauran los bundles originales y se eliminan los archivos del skin que instaló esta aplicación. Tus partidas guardadas y tus otros skins no se tocan.",
      switchFirst: "Si CTRL 27 está seleccionado, vuelve antes al skin predeterminado en las Preferencias del juego.",
      confirm: "Desinstalar",
    },
    verifying: {
      title: "Steam está verificando los archivos del juego",
      body: "Steam muestra su propio progreso y descarga lo que falte o haya cambiado. Puede tardar unos minutos.",
      next: "Cuando Steam diga que ha terminado, vuelve aquí y elige Comprobar de nuevo en Inicio.",
    },
    steamFailed: "No se pudo contactar con Steam",
    verify: {
      title: "¿Verificar los archivos del juego con Steam?",
      body: "Steam comprueba todos los archivos de Football Manager 27 y descarga copias nuevas de los que falten o hayan cambiado.",
      withCtrl:
        "Eso incluye los bundles de CTRL 27, que Steam cambia por los originales del juego. Después, vuelve a instalar CTRL 27 aquí.",
      withoutCtrl: "También se deshacen los cambios que otros mods hayan hecho en los archivos propios del juego.",
      untouched: "Tus partidas guardadas, tu carpeta de skins y tus copias de seguridad no se tocan.",
      confirm: "Verificar con Steam",
    },
    badFolder: "Esa carpeta no sirve",
    badFile: "Ese archivo no sirve",
    openFailed: "No se pudo abrir la carpeta",
    trophiesFailed: "No se configuraron los trofeos",
    undoFailed: "No se deshizo la configuración de trofeos",
    trophiesDone: {
      title: (count: number) =>
        count === 1 ? `${n(count)} trofeo configurado` : `${n(count)} trofeos configurados`,
      renamed: (count: number) =>
        count === 1
          ? `${n(count)} imagen renombrada a <id>_trophy.png, y config.xml la asigna para CTRL 27.`
          : `${n(count)} imágenes renombradas a <id>_trophy.png, y config.xml las asigna para CTRL 27.`,
      alreadyNamed: "Las imágenes ya tenían el nombre correcto. config.xml las asigna para CTRL 27.",
      unmatched: (count: number) =>
        count === 1
          ? "1 imagen no se pudo asignar a ninguna competición, así que no se ha tocado."
          : `${n(count)} imágenes no se pudieron asignar a ninguna competición, así que no se han tocado.`,
      reload: "Si Football Manager 27 está abierto, usa Recargar skin o reinicia el juego para verlos.",
    },
    installPack: {
      title: "¿Instalar este pack de trofeos?",
      found: (count: number) =>
        `${count === 1 ? `Se ha encontrado ${n(count)} trofeo` : `Se han encontrado ${n(count)} trofeos`}. Las imágenes se copian a graphics/trophy en tu carpeta de datos de usuario, se renombran a <id>_trophy.png y se asignan en config.xml para CTRL 27.`,
      body: "Sus imágenes se copian a graphics/trophy en tu carpeta de datos de usuario, se renombran a <id>_trophy.png y se asignan en config.xml para CTRL 27.",
      kept: "Las imágenes que ya están ahí se conservan, salvo que el pack tenga una más nueva para la misma competición.",
      confirm: "Instalar",
    },
    setUp: {
      title: "¿Configurar esta carpeta?",
      found: (count: number) =>
        count === 1 ? `Se ha encontrado ${n(count)} trofeo.` : `Se han encontrado ${n(count)} trofeos.`,
      rename: (count: number) =>
        count === 1
          ? "1 imagen se renombra a <id>_trophy.png donde está, y se reescribe config.xml para asignarlas para CTRL 27."
          : `${n(count)} imágenes se renombran a <id>_trophy.png donde están, y se reescribe config.xml para asignarlas para CTRL 27.`,
      rewrite: "Se reescribe config.xml para asignarlas para CTRL 27.",
      undoable: "El config.xml original se guarda junto al nuevo, y Deshacer deja la carpeta como estaba.",
      badNameBody:
        "Football Manager 27 no muestra los trofeos de una carpeta con ese nombre. Primero cámbiale el nombre a trophy y vuelve a elegirla.",
      confirm: "Configurar",
    },
    undo: {
      title: "¿Deshacer la configuración de trofeos?",
      body: "Las imágenes recuperan sus nombres originales y se restaura el config.xml original. No se elimina ninguna imagen. CTRL 27 muestra su trofeo incluido hasta que se vuelva a configurar la carpeta.",
      confirm: "Deshacer",
      doneTitle: "La carpeta de trofeos está como estaba",
      renamed: (count: number) =>
        count === 1
          ? `${n(count)} imagen ha recuperado su nombre`
          : `${n(count)} imágenes han recuperado su nombre`,
      configRestored: ", y se ha restaurado el config.xml original.",
      end: ".",
    },
    noTrophies: {
      title: "No se encontraron trofeos ahí",
      body: "Un pack de trofeos tiene imágenes PNG con el ID de la competición como nombre, como 11.png, o un config.xml que las asigna a las competiciones.",
    },
    alreadySetUp: {
      title: "Esa carpeta ya está configurada",
      body: (count: number) =>
        count === 1
          ? `${n(count)} trofeo ya tiene nombre y está asignado para CTRL 27. No hay nada que hacer.`
          : `${n(count)} trofeos ya tienen nombre y están asignados para CTRL 27. No hay nada que hacer.`,
      badNameBody:
        "Football Manager 27 no muestra los trofeos de una carpeta con ese nombre. Cierra el juego y cámbiale el nombre a trophy.",
    },
  },

  engine: {
    network: (reason: string) =>
      `No se pudo conectar con el servidor de versiones (${reason}). Comprueba tu conexión y vuelve a intentarlo.`,
    signature: (reason: string) =>
      `El manifiesto de la versión no superó la comprobación de firma (${reason}). No se ha cambiado nada. Vuelve a intentarlo más tarde.`,
    manifest: (reason: string) =>
      `El manifiesto de la versión no es válido (${reason}). No se ha cambiado nada. Vuelve a intentarlo más tarde.`,
    hashMismatch: (name: string) =>
      `${name} no coincide con su suma de comprobación. No se ha cambiado nada. Vuelve a intentarlo.`,
    gameRunning: "Football Manager 27 está abierto. Cierra el juego y vuelve a intentarlo.",
    notWritable: (path: string, hint: string) => `CTRL Companion no puede escribir en ${path}. ${hint}`,
    hintGamePass:
      "Game Pass mantiene bloqueada esta carpeta, así que CTRL Companion no puede cambiarla. Sigue los pasos manuales del README.",
    hintAdmin: "Reinicia CTRL Companion como administrador y vuelve a intentarlo.",
    hintMac:
      "Abre Ajustes del Sistema > Privacidad y seguridad > Gestión de apps, permite CTRL Companion y vuelve a intentarlo.",
    hintDefender:
      "Seguridad de Windows la bloquea con el Acceso controlado a carpetas. Abre Seguridad de Windows > Protección antivirus y contra amenazas > Administrar la protección contra ransomware > Permitir una aplicación a través de Acceso controlado a carpetas, añade CTRL Companion y vuelve a intentarlo.",
    hintFolder:
      "Puede que el antivirus o la protección contra ransomware la esté bloqueando. Permite CTRL Companion allí o elige otra carpeta en Ajustes.",
    blocked: (count: number) =>
      count === 1
        ? "1 archivo del juego no coincide con ninguna versión compatible del juego. El juego se ha actualizado, u otro mod lo ha cambiado."
        : `${n(count)} archivos del juego no coinciden con ninguna versión compatible del juego. El juego se ha actualizado, u otro mod los ha cambiado.`,
    missingGameFiles: (count: number) =>
      count === 1
        ? "Falta 1 archivo del juego. En Steam, usa Verificar integridad de los archivos del juego y vuelve a intentarlo."
        : `Faltan ${n(count)} archivos del juego. En Steam, usa Verificar integridad de los archivos del juego y vuelve a intentarlo.`,
    cancelled: "Cancelado. No se ha cambiado nada.",
    noGame: "No se encontró Football Manager 27. Elige la carpeta del juego en Ajustes.",
    noUserDir: "No se encontró la carpeta de datos de usuario de Football Manager 27. Elígela en Ajustes.",
    appTooOld: (required: string, running: string) =>
      `Esta versión necesita CTRL Companion ${required} o posterior. Tienes la versión ${running}. Actualiza primero la aplicación.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 está en la versión ${game}, y esta versión de CTRL necesita la versión ${required} o posterior. No se ha cambiado nada. Actualiza el juego y vuelve a intentarlo.`,
    platformNotReleased: (platform: string) => `Esta versión aún no tiene bundles para ${platform}.`,
    noRelease: "Aún no se ha cargado la información de versiones. Comprueba tu conexión y vuelve a intentarlo.",
  },
};

export default es;
