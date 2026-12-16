// Brazilian Portuguese.
import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("pt-BR");

const pt: Strings = {
  update: {
    title: "Atualizar CTRL Companion",
    restart: "O CTRL Companion será reiniciado automaticamente após a atualização.",
    notes: "Novidades",
    later: "Mais tarde",
    now: "Atualizar agora",
  },
  preview: {
    title: "Revisar alterações",
    download: "Tamanho do download",
    space: "Espaço extra estimado",
    show: "Ver arquivos",
    hide: "Ocultar arquivos",
    replace: "Arquivos do jogo a substituir",
    backups: "Novos backups",
    backup: "Fazer backup antes",
    unknown: "Não reconhecido",
    installSkin: "Instalar a pasta da skin CTRL 27",
    updateSkin: "Atualizar a pasta da skin CTRL 27",
    repairSkin: "Reparar a pasta da skin CTRL 27",
    changed: "O plano de instalação mudou. Confira os detalhes e tente novamente.",
  },
  tools: {
    play: "Jogar Football Manager 27",
    launching: "Abrindo o Steam…",
    copy: "Copiar diagnóstico",
    copied: "Diagnóstico copiado",
    copyManually: "Selecione e copie este relatório",
    privacy: "Inclui versões, estado da instalação e códigos de erro recentes. Sem caminhos ou registros.",
    remaining: (time: string) => `Faltam cerca de ${time}`,
    space: (mb: string, path: string) => `Libere pelo menos ${mb} MB na unidade que contém ${path} e tente novamente.`,
    launchFailed: "Não foi possível iniciar o Football Manager 27. Abra o Steam e tente novamente.",
    busy: "Outra tarefa está em andamento. Aguarde a conclusão.",
  },
  nav: {
    sections: "Seções",
    home: "Início",
    changelog: "Alterações",
    extras: "Extras",
    settings: "Configurações",
    minimise: "Minimizar",
    maximise: "Maximizar",
    restore: "Restaurar",
    close: "Fechar",
  },

  common: {
    cancel: "Cancelar",
    done: "Pronto",
    checkAgain: "Verificar de novo",
    tryAgain: "Tentar de novo",
    change: "Alterar",
    chooseFolder: "Escolher pasta",
    notFound: "Não encontrado",
    unknown: "Desconhecido",
    none: "Nenhum",
    dismiss: "Dispensar",
    verifyGameFiles: "Verificar arquivos do jogo",
    updateTheApp: "Atualizar o aplicativo",
    openManualSteps: "Abrir os passos manuais",
    troubleshooting: "Solução de problemas",
    or: (items: string[]) => items.join(" ou "),
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Escolhido por você",
  },

  tasks: {
    install: "Instalando a CTRL 27",
    restore: "Restaurando os bundles originais",
    uninstall: "Desinstalando a CTRL 27",
    appUpdate: "Atualizando o CTRL Companion",
    trophies: "Configurando os troféus",
    trophyUndo: "Desfazendo a configuração dos troféus",
  },

  progress: {
    gettingReady: "Preparando",
    cancelling: "Cancelando",
    details: "Detalhes",
    hideDetails: "Ocultar detalhes",
    almostDone: "Quase pronto. Mantenha o aplicativo aberto.",
    nothingLogged: "Nada registrado ainda.",
    downloadingApp: "Baixando o aplicativo",
    restarting: "Reiniciando",
    steps: {
      checking: "Verificando os arquivos do jogo",
      downloading: "Baixando",
      backingUp: "Fazendo backup dos bundles originais",
      staging: "Preparando os arquivos",
      swapping: "Instalando",
      finishing: "Finalizando",
      restoring: "Restaurando os bundles originais",
      copying: "Copiando as imagens dos troféus",
      configuring: "Configurando os troféus",
    },
  },

  home: {
    checking: "Verificando os arquivos do jogo",
    yourLauncher: "o seu launcher",
    installAnyway: "Instalar mesmo assim",
    viewChangelog: "Ver alterações",
    failed: "Não deu certo",
    restartAsAdmin: "Reiniciar como administrador",
    openWindowsSecurity: "Abrir a Segurança do Windows",
    howToVerify: "Como verificar os arquivos do jogo",

    facts: {
      installed: "Instalada",
      latest: "Mais recente",
      gameVersion: "Versão do jogo",
      game: "Jogo",
      gameFrom: (store: string) => `Jogo, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Não instalada",
      headline: (version: string) => `Instalar a CTRL 27 ${version}`,
      body: (size: string) =>
        `Download de ${size}. Antes, é feito um backup dos bundles originais do jogo, e um clique os restaura.`,
      button: "Instalar",
    },
    updateAvailable: {
      status: "Atualização disponível",
      headline: (version: string) => `A CTRL 27 ${version} está pronta`,
      body: (size: string) => `Download de ${size}. Só os arquivos que mudaram são substituídos.`,
      button: (version: string) => `Atualizar para a ${version}`,
    },
    repair: {
      status: "Precisa de reparo",
      headline: "Alguns arquivos mudaram",
      body: (count: number, version: string, size: string) =>
        count === 1
          ? `${n(count)} item não corresponde mais à CTRL 27 ${version}. O reparo baixa ${size} e o corrige.`
          : `${n(count)} itens não correspondem mais à CTRL 27 ${version}. O reparo baixa ${size} e os corrige.`,
      button: "Reparar",
    },
    upToDate: {
      status: "Atualizada",
      headline: (version: string) => `A CTRL 27 ${version} está instalada`,
      body: "Abra o Football Manager 27, vá em Preferências e escolha a CTRL 27 como sua skin.",
      button: "Atualizada",
    },
    missingFiles: {
      status: "Arquivos do jogo ausentes",
      headline: "Faltam alguns arquivos do jogo",
      body: (count: number, fix: string) =>
        `${n(count)} ${count === 1 ? "bundle não foi encontrado" : "bundles não foram encontrados"} na pasta do jogo. ${fix} e confira de novo.`,
      fixSteam: "Verifique os arquivos do jogo com a Steam",
      fixLauncher: (launcher: string) => `Verifique ou repare o jogo usando ${launcher}`,
    },
    filesChanged: {
      status: "Arquivos do jogo alterados",
      headline: "Alguns arquivos do jogo não conferem",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        `Seu jogo está na versão ${gameVersion}, que a CTRL 27 ${version} suporta, mas ${n(count)} ${count === 1 ? "bundle não é o original do jogo. Outro mod pode tê-lo alterado" : "bundles não são os originais do jogo. Outro mod pode tê-los alterado"}. Verifique os arquivos do jogo usando ${launcher} e confira de novo.`,
    },
    waiting: {
      status: "Aguardando uma atualização da CTRL",
      headline: (gameVersion: string) => `O Football Manager agora está na ${gameVersion}`,
      body: (version: string, builds: string, gameVersion: string) =>
        `A CTRL 27 ${version} foi feita para a ${builds}, e os bundles dela precisam de uma nova versão para a ${gameVersion}. Até lá, a skin não vai ficar certa. Este aplicativo vai oferecer a atualização quando ela for publicada.`,
      headlineUnknown: "O jogo foi atualizado",
      bodyUnknown:
        "Os bundles da CTRL 27 precisam de uma nova versão para esta build do jogo. Até lá, a skin não vai ficar certa. Este aplicativo vai oferecer a atualização quando ela for publicada.",
    },
    gameTooOld: {
      status: "Atualização do jogo necessária",
      headline: (builds: string) => `Atualize o Football Manager para a ${builds}`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Seu jogo está na ${gameVersion}. A CTRL 27 ${version} precisa da ${builds} e não funciona em versões anteriores, então ainda não pode ser instalada. Atualize o jogo usando ${launcher} e confira de novo.`,
    },
    noManifest: {
      status: "Offline",
      headline: "As informações da versão não estão disponíveis",
      body: "Verifique sua conexão e tente de novo.",
    },
    appUpdateRequired: {
      status: "Atualização do aplicativo necessária",
      headline: "Atualize o CTRL Companion primeiro",
      body: (version: string, minApp: string, running: string) =>
        `A CTRL 27 ${version} precisa do CTRL Companion ${minApp} ou mais recente. Você tem a ${running}.`,
      button: (version: string) => `Atualizar o aplicativo para a ${version}`,
    },
    platformNotReleased: {
      status: "Ainda não disponível",
      headlineMac: "Ainda não há bundles para macOS",
      headlineWin: "Ainda não há bundles para Windows",
      body: (version: string) =>
        `A CTRL 27 ${version} não foi publicada para esta plataforma. Confira de novo depois da próxima versão.`,
    },

    gameRunning: {
      title: "O Football Manager 27 está aberto",
      body: "Feche o jogo antes de instalar. Os arquivos não podem ser substituídos com ele aberto.",
    },
    recovered: {
      title: "Uma instalação anterior não terminou",
      body: "Os arquivos originais foram devolvidos, então o jogo está como estava. Você pode começar de novo.",
    },
    gamePass: {
      title: "Parece uma instalação do Game Pass",
      body: "O Game Pass costuma manter a pasta do jogo bloqueada. Se a instalação não conseguir gravar nela, use os passos manuais.",
    },
    devCopy:
      "A pasta da skin é uma cópia de trabalho do git, então o aplicativo não mexe nela e cuida apenas dos bundles.",
    stale: "Você está offline. Estas são as últimas informações de versão que o aplicativo salvou.",
    appUpdate: (version: string) => `O CTRL Companion ${version} está disponível`,

    untested: {
      title: (gameVersion: string) => `Não testada com o Football Manager ${gameVersion}`,
      release: (version: string, builds: string) => `A CTRL 27 ${version} foi feita para o Football Manager ${builds}.`,
      installed:
        "Os arquivos instalados ainda conferem, então a skin pode funcionar como está. Se as telas parecerem erradas, restaure os arquivos originais em Configurações e aguarde a próxima versão da CTRL.",
      notInstalled:
        "Os arquivos do jogo que ela substitui são iguais na sua versão, então ela pode ser instalada, mas não foi testada nessa versão. Se as telas parecerem erradas, um clique em Configurações restaura os originais.",
    },
  },

  firstRun: {
    title: "Encontre o seu jogo",
    several: "Mais de uma instalação do Football Manager 27 foi encontrada. Escolha em qual delas instalar a CTRL 27.",
    notFound: "O Football Manager 27 não foi encontrado nos lugares de costume. Escolha a pasta onde ele está instalado.",
    oneMore: "O jogo foi encontrado. Falta mais uma pasta.",
    gameFolder: "Pasta do jogo",
    useThis: "Usar esta",
    pickMac: "Escolha o aplicativo Football Manager 27 ou a pasta que o contém.",
    pickWin: "Escolha a pasta que contém fm.exe. Na Steam: Gerenciar, depois Explorar arquivos locais.",
    userFolder: "Pasta de dados do usuário",
    userHelp:
      "É a pasta que guarda seus jogos salvos, skins e gráficos. Se você ainda não abriu o jogo, abra uma vez para que a pasta seja criada.",
  },

  changelog: {
    title: "Registro de alterações",
    openOnGitHub: "Abrir a versão no GitHub",
    emptyTitle: "Ainda não há notas de versão",
    emptyBody: "As notas de versão aparecem aqui quando o aplicativo carregar as informações da versão mais recente.",
    installed: "Instalada",
    latest: "Mais recente",
  },

  extras: {
    title: "Extras",
    trophies: "Troféus",
    intro:
      "A CTRL 27 mostra o troféu de cada competição quando você tem um pacote de troféus. Sem ele, mostra um troféu incluído na skin.",
    noUserDirTitle: "A pasta de dados do usuário ainda não é conhecida",
    noUserDirBody: "Os troféus ficam na pasta graphics dela. Escolha primeiro a pasta de dados do usuário em Configurações.",
    yourPack: "Seu pacote de troféus",
    openFolder: "Abrir a pasta de troféus",
    undo: "Desfazer",
    setUp: "Configurar",
    noPack: "Ainda não há pacote de troféus. Siga os passos abaixo para adicionar um.",
    badNameTitle: "Uma pasta chamada trophies não funciona no jogo",
    badNameBody:
      "O Football Manager 27 não mostra troféus de uma pasta com esse nome. Feche o jogo e renomeie a pasta para trophy, ou instale o pacote de novo abaixo e remova a pasta antiga.",
    updatePack: "Atualizar ou substituir o pacote",
    addPack: "Adicionar um pacote",
    downloadPack: "Baixar o Trophies Megapack do sortitoutsi",
    recommended: "Recomendado",
    otherPacks:
      "Outros pacotes também funcionam, desde que as imagens tenham o ID da competição como nome ou estejam associadas em um config.xml.",
    getPack: "Baixar o pacote",
    installZip: "Instalar o ZIP",
    installZipBody: "As imagens são copiadas para graphics/trophy, renomeadas e associadas para a CTRL 27.",
    chooseZip: "Escolher ZIP",
    ownFolder: "Extraiu um pacote por conta própria ou já tem uma pasta de troféus em graphics?",
    useFolder: "Usar uma pasta",
    states: {
      ready: "Pronto",
      needsSetup: "Precisa de configuração",
      empty: "Vazio",
      missing: "Não instalado",
    },
    noImages: "Nenhuma imagem de troféu encontrada",
    trophyCount: (count: number) => `${n(count)} ${count === 1 ? "troféu" : "troféus"}`,
    unmatched: (count: number) => `${n(count)} sem correspondência`,
  },

  settings: {
    title: "Configurações",
    folders: "Pastas",
    gameFolder: "Pasta do jogo",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, versão ${version}` : store),
    openGameFolder: "Abrir a pasta do jogo",
    userFolder: "Pasta de dados do usuário",
    userDetail: "A CTRL 27 fica na pasta skins dela",
    openUserFolder: "Abrir a pasta de dados do usuário",
    backups: "Backups",
    originalBundles: "Bundles originais",
    backupSize: (files: number, size: string) => `${n(files)} ${files === 1 ? "arquivo" : "arquivos"}, ${size}`,
    nothingBackedUp: "Nenhum backup ainda",
    openBackupFolder: "Abrir a pasta de backup",
    restoreTitle: "Restaurar os bundles originais",
    restoreBody:
      "Devolve os bundles do próprio jogo e mantém a pasta da skin. Um arquivo que o jogo já substituiu não é alterado.",
    restore: "Restaurar",
    verifyTitle: "Verificar os arquivos do jogo com a Steam",
    verifyBody:
      "A Steam substitui qualquer arquivo do jogo ausente ou alterado, incluindo os bundles da CTRL 27. Use quando o jogo não carregar ou quando arquivos aparecerem como alterados.",
    verify: "Verificar",
    uninstallTitle: "Desinstalar a CTRL 27",
    uninstallBody:
      "Restaura os bundles originais e remove os arquivos da skin que este aplicativo instalou. Nada mais é removido.",
    uninstall: "Desinstalar",
    closeGame: "Feche o Football Manager 27 para restaurar ou desinstalar.",
    app: "Aplicativo",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `A versão ${version} está disponível.`,
    appChecks:
      "O aplicativo procura uma nova versão sempre que é aberto. Nada é instalado sem você apertar um botão.",
    latestVersion: "Você tem a versão mais recente.",
    checkFailed: "Não foi possível procurar uma atualização do aplicativo. Verifique sua conexão e tente de novo.",
    checking: "Verificando",
    checkForUpdates: "Procurar atualizações",
    language: "Idioma",
    languageBody: "O idioma em que o aplicativo é exibido. As notas de versão e o log ficam em inglês.",
    logs: "Logs",
    logsBody:
      "Um registro em texto simples do que o aplicativo fez. Anexe-o quando relatar um problema. Ele contém caminhos de arquivos e nada mais sobre você.",
    openLogFolder: "Abrir a pasta de logs",
    privacy:
      "O CTRL Companion só se conecta ao GitHub, para ler a lista de versões e baixar arquivos. Ele não envia dados sobre você. Fontes: Big Shoulders e Geist, sob a SIL Open Font License.",
  },

  pickers: {
    gameFolder: "Escolha a pasta do Football Manager 27",
    userFolder: "Escolha a pasta de dados do usuário do Football Manager 27",
    trophyPack: "Escolha um pacote de troféus",
    trophyFolder: "Escolha uma pasta de troféus",
  },

  dialogs: {
    installed: {
      title: (version: string) => `A CTRL 27 ${version} está instalada`,
      replaced: (count: number) => `${n(count)} ${count === 1 ? "bundle substituído" : "bundles substituídos"}`,
      noneReplaced: "Nenhum bundle precisou ser substituído",
      skinUpdated: ", e a pasta da skin está atualizada.",
      end: ".",
      next: "Abra o Football Manager 27, vá em Preferências e escolha a CTRL 27 como sua skin.",
      devCopy: "A pasta da skin é uma cópia de trabalho do git, então não foi alterada.",
    },
    restored: {
      titleUninstalled: "A CTRL 27 foi removida",
      titleRestored: "Bundles originais restaurados",
      restored: (count: number) =>
        `${n(count)} ${count === 1 ? "bundle restaurado" : "bundles restaurados"} do backup.`,
      noneRestored: "Nenhum bundle precisou ser restaurado.",
      skinFilesRemoved: (count: number) =>
        `${n(count)} ${count === 1 ? "arquivo da skin removido" : "arquivos da skin removidos"}.`,
      leftAlone: (count: number) =>
        count === 1
          ? "1 arquivo já tinha sido substituído pelo jogo, então não foi alterado."
          : `${n(count)} arquivos já tinham sido substituídos pelo jogo, então não foram alterados.`,
      missingBackup:
        "Não há backup dos arquivos abaixo. Para restaurá-los, clique com o botão direito em Football Manager 27 na Steam e escolha Propriedades, Arquivos instalados, Verificar integridade dos arquivos do jogo.",
      skinLeftAlone: "A pasta da skin não foi instalada por este aplicativo, então ficou onde está.",
      switchSkin: "Se a CTRL 27 ainda estiver selecionada no jogo, volte para a skin padrão em Preferências.",
    },
    appUpdateFailed: (reason: string) =>
      `A atualização do aplicativo não foi instalada (${reason}). Tente de novo ou baixe a versão mais recente no GitHub.`,
    installAnyway: {
      title: "Instalar mesmo assim?",
      body: (version: string) =>
        `Estes arquivos do jogo não correspondem a nenhuma build do jogo para a qual a CTRL 27 ${version} foi feita. Provavelmente o jogo foi atualizado, ou outro mod os alterou.`,
      risk: "Substituí-los por bundles feitos para outra build do jogo pode impedir que o jogo carregue. Antes, é feito um backup de cada arquivo, e Restaurar os bundles originais em Configurações os devolve.",
      safer: "É mais seguro esperar a próxima versão da CTRL 27.",
      confirm: "Instalar mesmo assim",
    },
    restore: {
      title: "Restaurar os bundles originais?",
      body: "Os bundles do próprio jogo são copiados de volta do backup. A pasta da skin continua, mas a CTRL 27 não vai ficar certa sem os bundles dela. Você pode instalar de novo a qualquer momento.",
      confirm: "Restaurar",
    },
    uninstall: {
      title: "Desinstalar a CTRL 27?",
      body: "Os bundles originais são restaurados e os arquivos da skin que este aplicativo instalou são removidos. Seus jogos salvos e outras skins não são alterados.",
      switchFirst: "Se a CTRL 27 estiver selecionada, volte antes para a skin padrão nas Preferências do jogo.",
      confirm: "Desinstalar",
    },
    verifying: {
      title: "A Steam está verificando os arquivos do jogo",
      body: "A Steam mostra o próprio progresso e baixa tudo o que estiver ausente ou alterado. Isso pode levar alguns minutos.",
      next: "Quando a Steam terminar, volte aqui e escolha Verificar de novo em Início.",
    },
    steamFailed: "Não foi possível acionar a Steam",
    verify: {
      title: "Verificar os arquivos do jogo com a Steam?",
      body: "A Steam confere cada arquivo do Football Manager 27 e baixa cópias novas dos que estiverem ausentes ou alterados.",
      withCtrl:
        "Isso inclui os bundles da CTRL 27, que a Steam troca de volta pelos originais do jogo. Depois, instale a CTRL 27 de novo aqui.",
      withoutCtrl: "As alterações que outros mods fizeram nos arquivos do próprio jogo também são desfeitas.",
      untouched: "Seus jogos salvos, a pasta skins e os backups não são alterados.",
      confirm: "Verificar com a Steam",
    },
    badFolder: "Essa pasta não vai funcionar",
    badFile: "Esse arquivo não vai funcionar",
    openFailed: "Não foi possível abrir a pasta",
    trophiesFailed: "Os troféus não foram configurados",
    undoFailed: "A configuração dos troféus não foi desfeita",
    trophiesDone: {
      title: (count: number) => `${n(count)} ${count === 1 ? "troféu configurado" : "troféus configurados"}`,
      renamed: (count: number) =>
        count === 1
          ? `${n(count)} imagem renomeada para <id>_trophy.png, e o config.xml a associa para a CTRL 27.`
          : `${n(count)} imagens renomeadas para <id>_trophy.png, e o config.xml as associa para a CTRL 27.`,
      alreadyNamed: "As imagens já tinham os nomes certos. O config.xml as associa para a CTRL 27.",
      unmatched: (count: number) =>
        count === 1
          ? "1 imagem não pôde ser associada a uma competição, então não foi alterada."
          : `${n(count)} imagens não puderam ser associadas a uma competição, então não foram alteradas.`,
      reload: "Se o Football Manager 27 estiver aberto, use Recarregar skin ou reinicie o jogo para vê-los.",
    },
    installPack: {
      title: "Instalar este pacote de troféus?",
      found: (count: number) =>
        `${n(count)} ${count === 1 ? "troféu encontrado" : "troféus encontrados"}. As imagens são copiadas para graphics/trophy na sua pasta de dados do usuário, renomeadas para <id>_trophy.png e associadas no config.xml para a CTRL 27.`,
      body: "As imagens são copiadas para graphics/trophy na sua pasta de dados do usuário, renomeadas para <id>_trophy.png e associadas no config.xml para a CTRL 27.",
      kept: "As imagens que já estão lá são mantidas, a menos que o pacote tenha uma mais nova para a mesma competição.",
      confirm: "Instalar",
    },
    setUp: {
      title: "Configurar esta pasta?",
      found: (count: number) => `${n(count)} ${count === 1 ? "troféu encontrado" : "troféus encontrados"}.`,
      rename: (count: number) =>
        count === 1
          ? "1 imagem é renomeada para <id>_trophy.png no mesmo lugar, e o config.xml é reescrito com as associações para a CTRL 27."
          : `${n(count)} imagens são renomeadas para <id>_trophy.png no mesmo lugar, e o config.xml é reescrito com as associações para a CTRL 27.`,
      rewrite: "O config.xml é reescrito com as associações para a CTRL 27.",
      undoable: "O config.xml original fica ao lado do novo, e Desfazer deixa a pasta como estava.",
      badNameBody:
        "O Football Manager 27 não mostra troféus de uma pasta com esse nome. Renomeie-a para trophy primeiro e escolha-a de novo.",
      confirm: "Configurar",
    },
    undo: {
      title: "Desfazer a configuração dos troféus?",
      body: "As imagens voltam aos nomes originais e o config.xml original é restaurado. Nenhuma imagem é removida. A CTRL 27 mostra o troféu incluído até a pasta ser configurada de novo.",
      confirm: "Desfazer",
      doneTitle: "A pasta de troféus voltou a ser como era",
      renamed: (count: number) =>
        `${n(count)} ${count === 1 ? "imagem voltou ao nome original" : "imagens voltaram ao nome original"}`,
      configRestored: ", e o config.xml original foi restaurado.",
      end: ".",
    },
    noTrophies: {
      title: "Nenhum troféu foi encontrado aí",
      body: "Um pacote de troféus tem imagens PNG com o ID da competição como nome, como 11.png, ou um config.xml que as associa às competições.",
    },
    alreadySetUp: {
      title: "Essa pasta já está configurada",
      body: (count: number) =>
        count === 1
          ? `${n(count)} troféu já tem o nome certo e está associado para a CTRL 27. Não há nada a fazer.`
          : `${n(count)} troféus já têm o nome certo e estão associados para a CTRL 27. Não há nada a fazer.`,
      badNameBody:
        "O Football Manager 27 não mostra troféus de uma pasta com esse nome. Feche o jogo e renomeie-a para trophy.",
    },
  },

  engine: {
    network: (reason: string) =>
      `Não foi possível acessar o servidor de versões (${reason}). Verifique sua conexão e tente de novo.`,
    signature: (reason: string) =>
      `O manifesto da versão falhou na verificação de assinatura (${reason}). Nada foi alterado. Tente de novo mais tarde.`,
    manifest: (reason: string) =>
      `O manifesto da versão não é válido (${reason}). Nada foi alterado. Tente de novo mais tarde.`,
    hashMismatch: (name: string) =>
      `${name} não correspondeu ao checksum esperado. Nada foi alterado. Tente de novo.`,
    gameRunning: "O Football Manager 27 está aberto. Feche o jogo e tente de novo.",
    notWritable: (path: string, hint: string) => `O CTRL Companion não consegue gravar em ${path}. ${hint}`,
    hintGamePass:
      "O Game Pass mantém esta pasta bloqueada, então o CTRL Companion não consegue alterá-la. Use os passos manuais do README.",
    hintAdmin: "Reinicie o CTRL Companion como administrador e tente de novo.",
    hintMac:
      "Abra Ajustes do Sistema > Privacidade e Segurança > Gerenciamento de Apps, permita o CTRL Companion e tente de novo.",
    hintDefender:
      "A Segurança do Windows está bloqueando a pasta com o Acesso controlado a pastas. Abra Segurança do Windows > Proteção contra vírus e ameaças > Gerenciar proteção contra ransomware > Permitir um aplicativo pelo Acesso controlado a pastas, adicione o CTRL Companion e tente de novo.",
    hintFolder:
      "Um antivírus ou a proteção contra ransomware pode estar bloqueando a pasta. Permita o CTRL Companion ali ou escolha outra pasta em Configurações.",
    blocked: (count: number) =>
      count === 1
        ? "1 arquivo do jogo não corresponde a nenhuma build do jogo compatível. O jogo foi atualizado, ou outro mod o alterou."
        : `${n(count)} arquivos do jogo não correspondem a nenhuma build do jogo compatível. O jogo foi atualizado, ou outro mod os alterou.`,
    missingGameFiles: (count: number) =>
      count === 1
        ? "Falta 1 arquivo do jogo. Na Steam, use Verificar integridade dos arquivos do jogo e tente de novo."
        : `Faltam ${n(count)} arquivos do jogo. Na Steam, use Verificar integridade dos arquivos do jogo e tente de novo.`,
    cancelled: "Cancelado. Nada foi alterado.",
    noGame: "O Football Manager 27 não foi encontrado. Escolha a pasta do jogo em Configurações.",
    noUserDir: "A pasta de dados do usuário do Football Manager 27 não foi encontrada. Escolha-a em Configurações.",
    appTooOld: (required: string, running: string) =>
      `Esta versão precisa do CTRL Companion ${required} ou mais recente. Você tem a ${running}. Atualize o aplicativo primeiro.`,
    gameTooOld: (game: string, required: string) =>
      `O Football Manager 27 está na ${game}, e esta versão precisa da ${required} ou mais recente. Nada foi alterado. Atualize o jogo e tente de novo.`,
    platformNotReleased: (platform: string) => `Esta versão ainda não tem bundles para ${platform}.`,
    noRelease: "Nenhuma informação de versão foi carregada ainda. Verifique sua conexão e tente de novo.",
  },
};

export default pt;
