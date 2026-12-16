// Names, versions and paths take no Turkish suffixes here. Each sentence puts
// a noun or postposition after them, such as "${version} sürümü" or
// "${launcher} üzerinden", so the value stays as it is.
import type { Strings } from "./en";

const n = (value: number) => value.toLocaleString("tr");

const tr: Strings = {
  update: {
    title: "CTRL Companion’ı güncelle",
    restart: "Güncellemeden sonra CTRL Companion otomatik olarak yeniden başlayacak.",
    notes: "Yenilikler",
    later: "Daha sonra",
    now: "Şimdi güncelle",
  },
  preview: {
    title: "Değişiklikleri incele",
    download: "İndirme boyutu",
    space: "Tahmini ek alan",
    show: "Dosyaları göster",
    hide: "Dosyaları gizle",
    replace: "Değiştirilecek oyun dosyaları",
    backups: "Yeni yedekler",
    backup: "Önce yedekle",
    unknown: "Tanınmıyor",
    installSkin: "CTRL 27 tema klasörünü kur",
    updateSkin: "CTRL 27 tema klasörünü güncelle",
    repairSkin: "CTRL 27 tema klasörünü onar",
    changed: "Kurulum planı değişti. Ayrıntıları gözden geçirip tekrar dene.",
  },
  tools: {
    play: "Football Manager 27 oyna",
    launching: "Steam açılıyor…",
    copy: "Tanı bilgilerini kopyala",
    copied: "Tanı bilgileri kopyalandı",
    copyManually: "Raporu seçip kopyala",
    privacy: "Sürümler, kurulum durumu ve son hata kodlarını içerir. Dosya yollarını ve günlükleri içermez.",
    remaining: (time: string) => `Yaklaşık ${time} kaldı`,
    space: (mb: string, path: string) => `${path} klasörünün bulunduğu sürücüde en az ${mb} MB yer açıp tekrar dene.`,
    launchFailed: "Football Manager 27 başlatılamadı. Steam’i açıp tekrar dene.",
    busy: "Başka bir işlem devam ediyor. Bitmesini bekle.",
  },
  nav: {
    sections: "Bölümler",
    home: "Ana sayfa",
    changelog: "Değişiklikler",
    extras: "Ekstralar",
    settings: "Ayarlar",
    minimise: "Simge durumuna küçült",
    maximise: "Ekranı kapla",
    restore: "Önceki boyuta getir",
    close: "Kapat",
  },

  common: {
    cancel: "İptal",
    done: "Tamam",
    checkAgain: "Yeniden denetle",
    tryAgain: "Yeniden dene",
    change: "Değiştir",
    chooseFolder: "Klasör seç",
    notFound: "Bulunamadı",
    unknown: "Bilinmiyor",
    none: "Yok",
    dismiss: "Gizle",
    verifyGameFiles: "Oyun dosyalarını doğrula",
    updateTheApp: "Uygulamayı güncelle",
    openManualSteps: "Elle kurulum adımlarını aç",
    troubleshooting: "Sorun giderme",
    or: (items: string[]) => items.join(" veya "),
  },

  stores: {
    steam: "Steam",
    epic: "Epic Games",
    gamePass: "Game Pass",
    manual: "Sizin seçtiğiniz",
  },

  tasks: {
    install: "CTRL 27 kuruluyor",
    restore: "Özgün bundle dosyaları geri yükleniyor",
    uninstall: "CTRL 27 kaldırılıyor",
    appUpdate: "CTRL Companion güncelleniyor",
    trophies: "Kupalar ayarlanıyor",
    trophyUndo: "Kupa ayarı geri alınıyor",
  },

  progress: {
    gettingReady: "Hazırlanıyor",
    cancelling: "İptal ediliyor",
    details: "Ayrıntılar",
    hideDetails: "Ayrıntıları gizle",
    almostDone: "Neredeyse bitti. Uygulamayı açık tutun.",
    nothingLogged: "Henüz kayıt yok.",
    downloadingApp: "Uygulama indiriliyor",
    restarting: "Yeniden başlatılıyor",
    steps: {
      checking: "Oyun dosyaları denetleniyor",
      downloading: "İndiriliyor",
      backingUp: "Özgün bundle dosyaları yedekleniyor",
      staging: "Dosyalar hazırlanıyor",
      swapping: "Kuruluyor",
      finishing: "Tamamlanıyor",
      restoring: "Özgün bundle dosyaları geri yükleniyor",
      copying: "Kupa görselleri kopyalanıyor",
      configuring: "Kupalar ayarlanıyor",
    },
  },

  home: {
    checking: "Oyun dosyalarınız denetleniyor",
    yourLauncher: "oyun başlatıcınız",
    installAnyway: "Yine de kur",
    viewChangelog: "Değişiklik günlüğünü gör",
    failed: "Bu işe yaramadı",
    restartAsAdmin: "Yönetici olarak yeniden başlat",
    openWindowsSecurity: "Windows Güvenliği’ni aç",
    howToVerify: "Oyun dosyaları nasıl doğrulanır",

    facts: {
      installed: "Kurulu",
      latest: "En yeni",
      gameVersion: "Oyun sürümü",
      game: "Oyun",
      gameFrom: (store: string) => `Oyun, ${store}`,
      latestOn: (version: string, date: string) => `${version}, ${date}`,
    },

    notInstalled: {
      status: "Kurulu değil",
      headline: (version: string) => `CTRL 27 ${version} sürümünü kur`,
      body: (size: string) =>
        `İndirme boyutu: ${size}. Özgün oyun bundle dosyalarınız önce yedeklenir ve tek tıkla geri yüklenebilir.`,
      button: "Kur",
    },
    updateAvailable: {
      status: "Güncelleme var",
      headline: (version: string) => `CTRL 27 ${version} sürümü hazır`,
      body: (size: string) => `İndirme boyutu: ${size}. Yalnızca değişen dosyalar değiştirilir.`,
      button: (version: string) => `${version} sürümüne güncelle`,
    },
    repair: {
      status: "Onarım gerekiyor",
      headline: "Bazı dosyalar değişmiş",
      body: (count: number, version: string, size: string) =>
        `${n(count)} öğe artık CTRL 27 ${version} sürümüyle eşleşmiyor. Onarım ${size} indirir ve ${count === 1 ? "bu öğeyi" : "bu öğeleri"} düzeltir.`,
      button: "Onar",
    },
    upToDate: {
      status: "Güncel",
      headline: (version: string) => `CTRL 27 ${version} sürümü kurulu`,
      body: "Football Manager 27 oyununu açın, Tercihler bölümüne gidin ve CTRL 27 skinini seçin.",
      button: "Güncel",
    },
    missingFiles: {
      status: "Oyun dosyaları eksik",
      headline: "Bazı oyun dosyaları eksik",
      body: (count: number, fix: string) =>
        `${n(count)} bundle dosyası oyun klasöründe bulunamadı. ${fix}, sonra yeniden denetleyin.`,
      fixSteam: "Oyun dosyalarını Steam ile doğrulayın",
      fixLauncher: (launcher: string) => `Oyunu ${launcher} üzerinden doğrulayın veya onarın`,
    },
    filesChanged: {
      status: "Oyun dosyaları değişmiş",
      headline: "Bazı oyun dosyaları eşleşmiyor",
      body: (gameVersion: string, version: string, count: number, launcher: string) =>
        `Oyununuz ${gameVersion} sürümünde ve CTRL 27 ${version} bu sürümü destekliyor, ama ${n(count)} bundle dosyası oyunun özgün dosyası değil. ${count === 1 ? "Bu dosyayı" : "Bu dosyaları"} başka bir mod değiştirmiş olabilir. Oyun dosyalarını ${launcher} üzerinden doğrulayın, sonra yeniden denetleyin.`,
    },
    waiting: {
      status: "CTRL güncellemesi bekleniyor",
      headline: (gameVersion: string) => `Football Manager artık ${gameVersion} sürümünde`,
      body: (version: string, builds: string, gameVersion: string) =>
        `CTRL 27 ${version} sürümü ${builds} için hazırlandı. Bundle dosyaları için ${gameVersion} sürümüne uygun yeni bir sürüm gerekiyor. O zamana kadar skin doğru görünmez. Güncelleme yayımlandığında bu uygulama size sunar.`,
      headlineUnknown: "Oyun güncellendi",
      bodyUnknown:
        "CTRL 27 bundle dosyaları için bu oyun sürümüne uygun yeni bir sürüm gerekiyor. O zamana kadar skin doğru görünmez. Güncelleme yayımlandığında bu uygulama size sunar.",
    },
    gameTooOld: {
      status: "Oyun güncellemesi gerekiyor",
      headline: (builds: string) => `Football Manager oyununu ${builds} sürümüne güncelleyin`,
      body: (gameVersion: string, version: string, builds: string, launcher: string) =>
        `Oyununuz ${gameVersion} sürümünde. CTRL 27 ${version} için ${builds} sürümü gerekir ve eski sürümlerde çalışmaz, bu yüzden henüz kurulamaz. Oyunu ${launcher} üzerinden güncelleyin, sonra yeniden denetleyin.`,
    },
    noManifest: {
      status: "Çevrimdışı",
      headline: "Sürüm bilgisi alınamıyor",
      body: "Bağlantınızı denetleyin ve yeniden deneyin.",
    },
    appUpdateRequired: {
      status: "Uygulama güncellemesi gerekiyor",
      headline: "Önce CTRL Companion uygulamasını güncelleyin",
      body: (version: string, minApp: string, running: string) =>
        `CTRL 27 ${version} için CTRL Companion ${minApp} veya daha yeni bir sürüm gerekir. Sizdeki sürüm: ${running}.`,
      button: (version: string) => `Uygulamayı ${version} sürümüne güncelle`,
    },
    platformNotReleased: {
      status: "Henüz yok",
      headlineMac: "Henüz macOS bundle dosyası yok",
      headlineWin: "Henüz Windows bundle dosyası yok",
      body: (version: string) =>
        `CTRL 27 ${version} sürümü bu platform için yayımlanmadı. Bir sonraki sürümden sonra yeniden denetleyin.`,
    },

    gameRunning: {
      title: "Football Manager 27 açık",
      body: "Kurmadan önce oyunu kapatın. Oyun açıkken dosyalar değiştirilemez.",
    },
    recovered: {
      title: "Önceki bir kurulum tamamlanmadı",
      body: "Özgün dosyalar geri konuldu, yani oyun eskisi gibi. Yeniden başlayabilirsiniz.",
    },
    gamePass: {
      title: "Bu bir Game Pass kurulumu gibi görünüyor",
      body: "Game Pass oyun klasörünü çoğu zaman kilitli tutar. Kurulum klasöre yazamazsa elle kurulum adımlarını kullanın.",
    },
    devCopy:
      "Skin klasörü bir git çalışma kopyası. Bu yüzden uygulama ona dokunmaz, yalnızca bundle dosyalarını yönetir.",
    stale: "Çevrimdışısınız. Bu, uygulamanın kaydettiği son sürüm bilgisi.",
    appUpdate: (version: string) => `CTRL Companion ${version} sürümü çıktı`,

    untested: {
      title: (gameVersion: string) => `Football Manager ${gameVersion} ile test edilmedi`,
      release: (version: string, builds: string) =>
        `CTRL 27 ${version} sürümü Football Manager ${builds} için hazırlandı.`,
      installed:
        "Kurulu dosyalar hâlâ eşleşiyor, yani skin olduğu gibi çalışabilir. Ekranlar yanlış görünürse Ayarlar bölümünden özgün dosyaları geri yükleyin ve bir sonraki CTRL sürümünü bekleyin.",
      notInstalled:
        "Değiştirdiği oyun dosyaları sizin sürümünüzde de aynı, yani kurulabilir, ama bu sürümde test edilmedi. Ekranlar yanlış görünürse Ayarlar bölümünde tek tıkla özgün dosyalar geri yüklenir.",
    },
  },

  firstRun: {
    title: "Oyununuzu bulun",
    several: "Birden fazla Football Manager 27 kurulumu bulundu. CTRL 27 skinini kurmak istediğiniz kurulumu seçin.",
    notFound: "Football Manager 27 olağan konumlarda bulunamadı. Oyunun kurulu olduğu klasörü seçin.",
    oneMore: "Oyun bulundu. Bir klasör daha gerekiyor.",
    gameFolder: "Oyun klasörü",
    useThis: "Bunu kullan",
    pickMac: "Football Manager 27 uygulamasını veya onu içeren klasörü seçin.",
    pickWin: "fm.exe dosyasını içeren klasörü seçin. Steam içinde: Yönet, sonra Yerel dosyalara göz at.",
    userFolder: "Kullanıcı verileri klasörü",
    userHelp:
      "Kayıtlı oyunlarınızı, skinlerinizi ve grafiklerinizi tutan klasör budur. Oyunu henüz başlatmadıysanız klasörün oluşması için bir kez başlatın.",
  },

  changelog: {
    title: "Değişiklik günlüğü",
    openOnGitHub: "Sürümü GitHub üzerinde aç",
    emptyTitle: "Henüz sürüm notu yok",
    emptyBody: "Uygulama en yeni sürüm bilgisini yükleyince sürüm notları burada görünür.",
    installed: "Kurulu",
    latest: "En yeni",
  },

  extras: {
    title: "Ekstralar",
    trophies: "Kupalar",
    intro:
      "Bir kupa paketiniz varsa CTRL 27 her turnuvanın kendi kupasını gösterir. Paket yoksa skinle gelen bir kupa gösterir.",
    noUserDirTitle: "Kullanıcı verileri klasörü henüz bilinmiyor",
    noUserDirBody:
      "Kupalar bu klasördeki graphics klasörüne gider. Önce Ayarlar bölümünden kullanıcı verileri klasörünü seçin.",
    yourPack: "Kupa paketiniz",
    openFolder: "Kupa klasörünü aç",
    undo: "Geri al",
    setUp: "Ayarla",
    noPack: "Henüz kupa paketi yok. Eklemek için aşağıdaki adımları izleyin.",
    badNameTitle: "Oyunda trophies adlı bir klasör çalışmaz",
    badNameBody:
      "Football Manager 27, bu adı taşıyan bir klasördeki kupaları göstermez. Oyunu kapatın, sonra klasörün adını trophy olarak değiştirin ya da paketi aşağıdan yeniden kurup eski klasörü kaldırın.",
    updatePack: "Paketi güncelle veya değiştir",
    addPack: "Paket ekle",
    downloadPack: "Trophies Megapack paketini sortitoutsi sitesinden indir",
    recommended: "Önerilen",
    otherPacks:
      "Görselleri turnuva kimliğiyle adlandırılmış veya bir config.xml içinde eşlenmiş başka paketler de çalışır.",
    getPack: "Paketi indir",
    installZip: "ZIP dosyasını kur",
    installZipBody: "Paketin görselleri graphics/trophy klasörüne kopyalanır, CTRL 27 için yeniden adlandırılır ve eşlenir.",
    chooseZip: "ZIP seç",
    ownFolder: "Paketi kendiniz mi çıkardınız, yoksa graphics içinde zaten bir kupa klasörünüz mü var?",
    useFolder: "Klasör kullan",
    states: {
      ready: "Hazır",
      needsSetup: "Ayar gerekiyor",
      empty: "Boş",
      missing: "Kurulu değil",
    },
    noImages: "Kupa görseli bulunamadı",
    trophyCount: (count: number) => `${n(count)} kupa`,
    unmatched: (count: number) => `${n(count)} eşleşmeyen`,
  },

  settings: {
    title: "Ayarlar",
    folders: "Klasörler",
    gameFolder: "Oyun klasörü",
    gameDetail: (store: string, version: string | null) => (version ? `${store}, sürüm ${version}` : store),
    openGameFolder: "Oyun klasörünü aç",
    userFolder: "Kullanıcı verileri klasörü",
    userDetail: "CTRL 27, bu klasördeki skins klasörüne kurulur",
    openUserFolder: "Kullanıcı verileri klasörünü aç",
    backups: "Yedekler",
    originalBundles: "Özgün bundle dosyaları",
    backupSize: (files: number, size: string) => `${n(files)} dosya, ${size}`,
    nothingBackedUp: "Henüz yedek yok",
    openBackupFolder: "Yedek klasörünü aç",
    restoreTitle: "Özgün bundle dosyalarını geri yükle",
    restoreBody:
      "Oyunun kendi bundle dosyalarını geri koyar ve skin klasörünü korur. Oyunun zaten değiştirdiği bir dosyaya dokunulmaz.",
    restore: "Geri yükle",
    verifyTitle: "Oyun dosyalarını Steam ile doğrula",
    verifyBody:
      "Steam, CTRL 27 bundle dosyaları da dahil olmak üzere eksik veya değişmiş her oyun dosyasını değiştirir. Oyun açılmadığında veya dosyalar değişmiş olarak bildirildiğinde kullanın.",
    verify: "Doğrula",
    uninstallTitle: "CTRL 27 skinini kaldır",
    uninstallBody:
      "Özgün bundle dosyalarını geri yükler ve bu uygulamanın kurduğu skin dosyalarını kaldırır. Başka hiçbir şey kaldırılmaz.",
    uninstall: "Kaldır",
    closeGame: "Geri yüklemek veya kaldırmak için Football Manager 27 oyununu kapatın.",
    app: "Uygulama",
    appTitle: (version: string) => `CTRL Companion ${version}`,
    appAvailable: (version: string) => `${version} sürümü çıktı.`,
    appChecks:
      "Uygulama her açılışta yeni bir sürüm olup olmadığını denetler. Siz bir düğmeye basmadan hiçbir şey kurulmaz.",
    latestVersion: "En yeni sürümü kullanıyorsunuz.",
    checkFailed: "Uygulama güncellemesi denetlenemedi. Bağlantınızı denetleyin ve yeniden deneyin.",
    checking: "Denetleniyor",
    checkForUpdates: "Güncellemeleri denetle",
    language: "Dil",
    languageBody: "Uygulamanın gösterildiği dil. Sürüm notları ve günlük kayıtları İngilizce kalır.",
    logs: "Günlük kayıtları",
    logsBody:
      "Uygulamanın yaptıklarının düz metin kaydı. Bir sorun bildirirken ekleyin. Dosya yollarını içerir, sizinle ilgili başka bir şey içermez.",
    openLogFolder: "Günlük klasörünü aç",
    privacy:
      "CTRL Companion yalnızca sürüm listesini okumak ve dosyaları indirmek için GitHub ile bağlantı kurar. Sizinle ilgili hiçbir veri göndermez. Yazı tipleri: Big Shoulders ve Geist, SIL Open Font License kapsamında.",
  },

  pickers: {
    gameFolder: "Football Manager 27 klasörünü seçin",
    userFolder: "Football Manager 27 kullanıcı verileri klasörünü seçin",
    trophyPack: "Bir kupa paketi seçin",
    trophyFolder: "Bir kupa klasörü seçin",
  },

  dialogs: {
    installed: {
      title: (version: string) => `CTRL 27 ${version} sürümü kuruldu`,
      replaced: (count: number) => `${n(count)} bundle dosyası değiştirildi`,
      noneReplaced: "Değiştirilmesi gereken bundle dosyası yoktu",
      skinUpdated: ", skin klasörü de güncel.",
      end: ".",
      next: "Football Manager 27 oyununu açın, Tercihler bölümüne gidin ve CTRL 27 skinini seçin.",
      devCopy: "Skin klasörü bir git çalışma kopyası, bu yüzden ona dokunulmadı.",
    },
    restored: {
      titleUninstalled: "CTRL 27 kaldırıldı",
      titleRestored: "Özgün bundle dosyaları geri yüklendi",
      restored: (count: number) => `${n(count)} bundle dosyası yedekten geri yüklendi.`,
      noneRestored: "Geri yüklenmesi gereken bundle dosyası yoktu.",
      skinFilesRemoved: (count: number) => `${n(count)} skin dosyası kaldırıldı.`,
      leftAlone: (count: number) =>
        count === 1
          ? "1 dosya zaten oyun tarafından değiştirilmişti, bu yüzden ona dokunulmadı."
          : `${n(count)} dosya zaten oyun tarafından değiştirilmişti, bu yüzden onlara dokunulmadı.`,
      missingBackup:
        "Aşağıdaki dosyaların yedeği yok. Geri yüklemek için Steam içinde Football Manager 27 üzerine sağ tıklayın, sonra Özellikler, Yüklü Dosyalar, Oyun dosyalarının bütünlüğünü doğrula seçeneğini seçin.",
      skinLeftAlone: "Skin klasörü bu uygulama tarafından kurulmadı, bu yüzden yerinde bırakıldı.",
      switchSkin: "CTRL 27 oyunda hâlâ seçiliyse Tercihler bölümünden varsayılan skine geçin.",
    },
    appUpdateFailed: (reason: string) =>
      `Uygulama güncellemesi kurulamadı (${reason}). Yeniden deneyin veya en yeni sürümü GitHub üzerinden indirin.`,
    installAnyway: {
      title: "Yine de kurulsun mu?",
      body: (version: string) =>
        `Bu oyun dosyaları, CTRL 27 ${version} sürümünün hazırlandığı oyun sürümlerinin hiçbiriyle eşleşmiyor. Oyun büyük olasılıkla güncellendi veya başka bir mod bu dosyaları değiştirdi.`,
      risk: "Bu dosyaları başka bir oyun sürümü için hazırlanmış bundle dosyalarıyla değiştirmek oyunun açılmasını engelleyebilir. Her dosya önce yedeklenir ve Ayarlar bölümündeki Özgün bundle dosyalarını geri yükle seçeneği onları geri koyar.",
      safer: "Bir sonraki CTRL 27 sürümünü beklemek daha güvenli.",
      confirm: "Yine de kur",
    },
    restore: {
      title: "Özgün bundle dosyaları geri yüklensin mi?",
      body: "Oyunun kendi bundle dosyaları yedekten geri kopyalanır. Skin klasörü kalır, ama CTRL 27 kendi bundle dosyaları olmadan doğru görünmez. İstediğiniz zaman yeniden kurabilirsiniz.",
      confirm: "Geri yükle",
    },
    uninstall: {
      title: "CTRL 27 kaldırılsın mı?",
      body: "Özgün bundle dosyaları geri yüklenir ve bu uygulamanın kurduğu skin dosyaları kaldırılır. Kayıtlı oyunlarınıza ve diğer skinlerinize dokunulmaz.",
      switchFirst: "CTRL 27 seçiliyse önce oyunun Tercihler bölümünden varsayılan skine geçin.",
      confirm: "Kaldır",
    },
    verifying: {
      title: "Steam oyun dosyalarını doğruluyor",
      body: "Steam kendi ilerlemesini gösterir ve eksik veya değişmiş her şeyi indirir. Bu birkaç dakika sürebilir.",
      next: "Steam işini bitirdiğini söylediğinde buraya dönün ve Ana sayfa bölümünde Yeniden denetle düğmesine basın.",
    },
    steamFailed: "Steam ile iletişim kurulamadı",
    verify: {
      title: "Oyun dosyaları Steam ile doğrulansın mı?",
      body: "Steam, her Football Manager 27 dosyasını denetler ve eksik veya değişmiş olanların yeni kopyalarını indirir.",
      withCtrl:
        "Buna CTRL 27 bundle dosyaları da dahildir. Steam bunları oyunun özgün dosyalarıyla değiştirir. Sonra CTRL 27 skinini buradan yeniden kurun.",
      withoutCtrl: "Diğer modların oyunun kendi dosyalarında yaptığı değişiklikler de geri alınır.",
      untouched: "Kayıtlı oyunlarınıza, skins klasörünüze ve yedeklerinize dokunulmaz.",
      confirm: "Steam ile doğrula",
    },
    badFolder: "Bu klasör kullanılamaz",
    badFile: "Bu dosya kullanılamaz",
    openFailed: "Klasör açılamadı",
    trophiesFailed: "Kupalar ayarlanamadı",
    undoFailed: "Kupa ayarı geri alınamadı",
    trophiesDone: {
      title: (count: number) => `${n(count)} kupa ayarlandı`,
      renamed: (count: number) =>
        `${n(count)} görsel <id>_trophy.png olarak yeniden adlandırıldı ve config.xml ${count === 1 ? "bu görseli" : "bu görselleri"} CTRL 27 için eşliyor.`,
      alreadyNamed: "Görsellerin adları zaten doğruydu. config.xml bunları CTRL 27 için eşliyor.",
      unmatched: (count: number) =>
        count === 1
          ? "1 görsel hiçbir turnuvayla eşleştirilemedi, bu yüzden ona dokunulmadı."
          : `${n(count)} görsel hiçbir turnuvayla eşleştirilemedi, bu yüzden onlara dokunulmadı.`,
      reload:
        "Football Manager 27 açıksa kupaları görmek için Skini Yeniden Yükle seçeneğini kullanın veya oyunu yeniden başlatın.",
    },
    installPack: {
      title: "Bu kupa paketi kurulsun mu?",
      found: (count: number) =>
        `${n(count)} kupa bulundu. Görseller kullanıcı verileri klasörünüzdeki graphics/trophy klasörüne kopyalanır, <id>_trophy.png olarak yeniden adlandırılır ve CTRL 27 için config.xml içinde eşlenir.`,
      body: "Paketin görselleri kullanıcı verileri klasörünüzdeki graphics/trophy klasörüne kopyalanır, <id>_trophy.png olarak yeniden adlandırılır ve CTRL 27 için config.xml içinde eşlenir.",
      kept: "Paket aynı turnuva için daha yeni bir görsel içermiyorsa, orada zaten bulunan görseller korunur.",
      confirm: "Kur",
    },
    setUp: {
      title: "Bu klasör ayarlansın mı?",
      found: (count: number) => `${n(count)} kupa bulundu.`,
      rename: (count: number) =>
        `${n(count)} görsel bulunduğu yerde <id>_trophy.png olarak yeniden adlandırılır ve config.xml, CTRL 27 için eşleme yapacak şekilde yeniden yazılır.`,
      rewrite: "config.xml, CTRL 27 için eşleme yapacak şekilde yeniden yazılır.",
      undoable: "Özgün config.xml yenisinin yanında saklanır ve Geri al, klasörü eski haline döndürür.",
      badNameBody:
        "Football Manager 27, bu adı taşıyan bir klasördeki kupaları göstermez. Önce klasörün adını trophy olarak değiştirin, sonra yeniden seçin.",
      confirm: "Ayarla",
    },
    undo: {
      title: "Kupa ayarı geri alınsın mı?",
      body: "Görseller özgün adlarına döner ve özgün config.xml geri yüklenir. Hiçbir görsel kaldırılmaz. Klasör yeniden ayarlanana kadar CTRL 27 skinle gelen kupayı gösterir.",
      confirm: "Geri al",
      doneTitle: "Kupa klasörü eski haline döndü",
      renamed: (count: number) => `${n(count)} görsel özgün adına döndü`,
      configRestored: ", özgün config.xml de geri yüklendi.",
      end: ".",
    },
    noTrophies: {
      title: "Orada kupa bulunamadı",
      body: "Bir kupa paketinde, 11.png gibi turnuva kimliğiyle adlandırılmış PNG görseller veya bunları turnuvalarla eşleyen bir config.xml bulunur.",
    },
    alreadySetUp: {
      title: "Bu klasör zaten ayarlı",
      body: (count: number) =>
        `${n(count)} kupa CTRL 27 için zaten adlandırılmış ve eşlenmiş. Yapılacak bir şey yok.`,
      badNameBody:
        "Football Manager 27, bu adı taşıyan bir klasördeki kupaları göstermez. Oyunu kapatın, sonra klasörün adını trophy olarak değiştirin.",
    },
  },

  engine: {
    network: (reason: string) =>
      `Sürüm sunucusuna ulaşılamadı (${reason}). Bağlantınızı denetleyin ve yeniden deneyin.`,
    signature: (reason: string) =>
      `Sürüm manifest dosyası imza denetiminden geçemedi (${reason}). Hiçbir şey değiştirilmedi. Daha sonra yeniden deneyin.`,
    manifest: (reason: string) =>
      `Sürüm manifest dosyası geçerli değil (${reason}). Hiçbir şey değiştirilmedi. Daha sonra yeniden deneyin.`,
    hashMismatch: (name: string) =>
      `${name} dosyası beklenen sağlama toplamıyla eşleşmedi. Hiçbir şey değiştirilmedi. Yeniden deneyin.`,
    gameRunning: "Football Manager 27 açık. Oyunu kapatın ve yeniden deneyin.",
    notWritable: (path: string, hint: string) => `CTRL Companion şu konuma yazamıyor: ${path}. ${hint}`,
    hintGamePass:
      "Game Pass bu klasörü kilitli tutar, bu yüzden CTRL Companion onu değiştiremez. Bunun yerine README içindeki elle kurulum adımlarını kullanın.",
    hintAdmin: "CTRL Companion uygulamasını yönetici olarak yeniden başlatın ve yeniden deneyin.",
    hintMac:
      "Sistem Ayarları > Gizlilik ve Güvenlik > Uygulama Yönetimi bölümünü açın, CTRL Companion uygulamasına izin verin, sonra yeniden deneyin.",
    hintDefender:
      "Windows Güvenliği, Denetimli klasör erişimi ile bu klasörü engelliyor. Windows Güvenliği > Virüs ve tehdit koruması > Fidye yazılımı korumasını yönet > Bir uygulamaya Denetimli klasör erişimi üzerinden izin ver bölümünü açın, CTRL Companion uygulamasını ekleyin ve yeniden deneyin.",
    hintFolder:
      "Virüsten koruma veya fidye yazılımı koruması engelliyor olabilir. Orada CTRL Companion uygulamasına izin verin ya da Ayarlar bölümünden başka bir klasör seçin.",
    blocked: (count: number) =>
      count === 1
        ? "1 oyun dosyası desteklenen hiçbir oyun sürümüyle eşleşmiyor. Oyun güncellendi veya başka bir mod bu dosyayı değiştirdi."
        : `${n(count)} oyun dosyası desteklenen hiçbir oyun sürümüyle eşleşmiyor. Oyun güncellendi veya başka bir mod bu dosyaları değiştirdi.`,
    missingGameFiles: (count: number) =>
      `${n(count)} oyun dosyası eksik. Steam içinde Oyun dosyalarının bütünlüğünü doğrula seçeneğini kullanın, sonra yeniden deneyin.`,
    cancelled: "İptal edildi. Hiçbir şey değiştirilmedi.",
    noGame: "Football Manager 27 bulunamadı. Ayarlar bölümünden oyun klasörünü seçin.",
    noUserDir: "Football Manager 27 kullanıcı verileri klasörü bulunamadı. Ayarlar bölümünden bu klasörü seçin.",
    appTooOld: (required: string, running: string) =>
      `Bu CTRL sürümü için CTRL Companion ${required} veya daha yeni bir sürüm gerekir. Sizdeki sürüm: ${running}. Önce uygulamayı güncelleyin.`,
    gameTooOld: (game: string, required: string) =>
      `Football Manager 27 şu anda ${game} sürümünde. Bu CTRL sürümü için oyunun ${required} veya daha yeni bir sürümü gerekir. Hiçbir şey değiştirilmedi. Oyunu güncelleyin, sonra yeniden deneyin.`,
    platformNotReleased: (platform: string) => `Bu sürümde henüz ${platform} için bundle dosyası yok.`,
    noRelease: "Henüz sürüm bilgisi yüklenmedi. Bağlantınızı denetleyin ve yeniden deneyin.",
  },
};

export default tr;
