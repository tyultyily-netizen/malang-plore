import { LanguageCode } from '../types';

export interface Translations {
  brand: string;
  navExplore: string;
  navMap: string;
  navGems: string;
  navItinerary: string;
  installApp: string;
  installIos: string;
  signIn: string;
  signOut: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  heroMapCta: string;
  searchPlaceholder: string;
  searchButton: string;
  catAll: string;
  catCafe: string;
  catHotel: string;
  catAttraction: string;
  catUmkm: string;
  filterArea: string;
  filterMinRating: string;
  filterOpenNow: string;
  anyRating: string;
  loadingPlaces: string;
  noPlacesFound: string;
  noPlacesHint: string;
  placesError: string;
  retry: string;
  openNow: string;
  closedNow: string;
  reviews: string;
  addToRoute: string;
  inRoute: string;
  saveGem: string;
  saved: string;
  viewDetails: string;
  close: string;
  directions: string;
  writeReview: string;
  reviewPlaceholder: string;
  submitReview: string;
  signInToReview: string;
  communityReviews: string;
  googleReviews: string;
  noCommunityReviews: string;
  dropPinMode: string;
  dropPinActive: string;
  dropPinHint: string;
  gpsTrack: string;
  gpsStop: string;
  gpsCenter: string;
  gpsAccuracy: string;
  routePlanner: string;
  routeEmpty: string;
  routeCalculate: string;
  routeClear: string;
  routeDistance: string;
  routeDuration: string;
  modeDrive: string;
  modeWalk: string;
  modeBike: string;
  useMyLocation: string;
  customPinTitle: string;
  pinName: string;
  pinArea: string;
  pinCategory: string;
  pinNote: string;
  markHiddenGem: string;
  savePin: string;
  cancel: string;
  delete: string;
  savedGemsTitle: string;
  savedGemsSubtitle: string;
  noSavedGems: string;
  noSavedGemsHint: string;
  offlineReady: string;
  offlineBadge: string;
  onlineBadge: string;
  offlineBanner: string;
  offlineToggle: string;
  offlineMapTitle: string;
  offlineMapSubtitle: string;
  offlineCacheNow: string;
  offlineCachedAt: string;
  offlineModeNote: string;
  itineraryTitle: string;
  itinerarySubtitle: string;
  daysLabel: string;
  budgetLabel: string;
  budgetBackpacker: string;
  budgetComfort: string;
  budgetBoutique: string;
  paceLabel: string;
  paceRelaxed: string;
  paceBalanced: string;
  pacePacked: string;
  interestsLabel: string;
  includeSavedGems: string;
  generateItinerary: string;
  generatingItinerary: string;
  saveItinerary: string;
  itinerarySaved: string;
  savedItinerariesTitle: string;
  findOnMap: string;
  transportTip: string;
  offlineTip: string;
  estimatedTotal: string;
  footerNote: string;
  signedInAs: string;
  localModeHint: string;
  iosInstallTitle: string;
  iosInstallSteps: string;
  categoryHighlights: string;
  exploreCategory: string;
  noCoordinatesError: string;
  quotaWarningPrefix: string;
  quotaWarningLink: string;
  quotaWarningSuffix: string;
  mapTapToInteract: string;
  mapClickToInteract: string;
  mapScrollUnlockedHint: string;
  mapExitInteraction: string;
  mapExitHintDesktop: string;
  mapInteractiveActive: string;
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    brand: 'Malang Atlas',
    navExplore: 'Explore',
    navMap: 'Live Map',
    navGems: 'Hidden Gems',
    navItinerary: 'Itinerary',
    installApp: 'Install App',
    installIos: 'Install on iOS',
    signIn: 'Sign in',
    signOut: 'Sign out',
    heroTitle: 'Discover Malang City, Batu & highland craft',
    heroSubtitle: 'Live local directory for cafes, heritage hotels, volcanic waterfalls, and UMKM makers with GPS navigation, hidden-gem pins, and offline readiness.',
    heroCta: 'Explore directory',
    heroMapCta: 'Open live map',
    searchPlaceholder: 'Search cafes, bakso, batik UMKM, Coban waterfalls...',
    searchButton: 'Search',
    catAll: 'All',
    catCafe: 'Cafes',
    catHotel: 'Hotels',
    catAttraction: 'Attractions',
    catUmkm: 'UMKM',
    filterArea: 'Area',
    filterMinRating: 'Rating',
    filterOpenNow: 'Open now',
    anyRating: 'Any rating',
    loadingPlaces: 'Loading live places around Malang...',
    noPlacesFound: 'No places matched your current filter.',
    noPlacesHint: 'Try broadening your search, changing area, or lowering the minimum rating.',
    placesError: 'Unable to load live places right now. Check your connection or switch to Offline Mode.',
    retry: 'Retry',
    openNow: 'Open now',
    closedNow: 'Closed',
    reviews: 'reviews',
    addToRoute: 'Add to route',
    inRoute: 'In route',
    saveGem: 'Save gem',
    saved: 'Saved',
    viewDetails: 'Details',
    close: 'Close',
    directions: 'Route here',
    writeReview: 'Share a visitor review',
    reviewPlaceholder: 'What stood out? Share tips on pricing, parking, or best visiting hours...',
    submitReview: 'Post review',
    signInToReview: 'Sign in with Google to post community reviews.',
    communityReviews: 'Visitor reviews',
    googleReviews: 'Google reviews',
    noCommunityReviews: 'No community reviews yet. Be the first visitor to share a tip.',
    dropPinMode: 'Drop hidden-gem pin',
    dropPinActive: 'Tap map to place pin',
    dropPinHint: 'Click anywhere on the map to save a secret lookout, warung, or parking spot.',
    gpsTrack: 'Start GPS',
    gpsStop: 'Stop GPS',
    gpsCenter: 'Center GPS',
    gpsAccuracy: 'Accuracy',
    routePlanner: 'Route planner',
    routeEmpty: 'Add at least 2 places or saved pins to build a live route.',
    routeCalculate: 'Update route',
    routeClear: 'Clear',
    routeDistance: 'Distance',
    routeDuration: 'Est. time',
    modeDrive: 'Drive',
    modeWalk: 'Walk',
    modeBike: 'Motorbike',
    useMyLocation: 'Start from GPS',
    customPinTitle: 'Save dropped pin',
    pinName: 'Spot name',
    pinArea: 'District / Area',
    pinCategory: 'Category',
    pinNote: 'Offline tip or note',
    markHiddenGem: 'Mark as hidden gem',
    savePin: 'Save pin',
    cancel: 'Cancel',
    delete: 'Remove',
    savedGemsTitle: 'Saved gems & dropped pins',
    savedGemsSubtitle: 'Your personal collection of favorite cafes, UMKM workshops, and secret viewpoints, synced for offline exploration.',
    noSavedGems: 'No saved gems yet.',
    noSavedGemsHint: 'Bookmark businesses from the directory or use Drop hidden-gem pin on the Live Map.',
    offlineReady: 'Offline ready',
    offlineBadge: 'Offline Mode',
    onlineBadge: 'Online',
    offlineBanner: 'Offline Mode — Showing your cached pins, notes, saved itineraries, and GPS compass map.',
    offlineToggle: 'Offline view',
    offlineMapTitle: 'Offline GPS & Waypoint Compass',
    offlineMapSubtitle: 'Works with zero cellular signal in Tumpang, Bromo, or Batu highlands using your saved coordinates and device GPS.',
    offlineCacheNow: 'Save snapshot offline',
    offlineCachedAt: 'Last offline sync',
    offlineModeNote: 'Only your personal saved pins, notes, and itineraries are cached locally for offline viewing.',
    itineraryTitle: 'Personalized itinerary planner',
    itinerarySubtitle: 'Build a realistic, neighborhood-grouped Malang Raya route tailored to your days, budget in IDR, and interests.',
    daysLabel: 'Trip duration',
    budgetLabel: 'Budget tier',
    budgetBackpacker: 'Backpacker',
    budgetComfort: 'Comfort',
    budgetBoutique: 'Boutique',
    paceLabel: 'Pace',
    paceRelaxed: 'Relaxed',
    paceBalanced: 'Balanced',
    pacePacked: 'Full day',
    interestsLabel: 'Interests',
    includeSavedGems: 'Include my saved gems',
    generateItinerary: 'Generate itinerary',
    generatingItinerary: 'Crafting your Malang route...',
    saveItinerary: 'Save plan',
    itinerarySaved: 'Saved to your plans',
    savedItinerariesTitle: 'Saved itineraries',
    findOnMap: 'Find on map',
    transportTip: 'Getting around',
    offlineTip: 'Offline prep',
    estimatedTotal: 'Estimated budget',
    footerNote: 'Malang Atlas — Crafted for Malang City, Batu, and East Java travelers. Google Maps data subject to Google Maps Platform Terms of Service.',
    signedInAs: 'Signed in as',
    localModeHint: 'Saved locally on this device. Sign in to sync across devices.',
    iosInstallTitle: 'Install Malang Atlas on iPhone / iPad',
    iosInstallSteps: 'Tap the Share button in Safari, then choose Add to Home Screen for offline access.',
    categoryHighlights: 'Browse Malang by category',
    exploreCategory: 'Browse',
    noCoordinatesError: 'Location permission denied or unavailable. Enable GPS to track live position.',
    quotaWarningPrefix: 'Google Maps Platform quota reached. If you are the app owner, visit ',
    quotaWarningLink: 'maps developer site',
    quotaWarningSuffix: ' for instructions to update your account.',
    mapTapToInteract: 'Tap map to interact',
    mapClickToInteract: 'Click map to interact',
    mapScrollUnlockedHint: 'Page scroll stays unlocked until you enter map mode',
    mapExitInteraction: 'Exit map mode',
    mapExitHintDesktop: 'Press Esc or click outside to resume scrolling',
    mapInteractiveActive: 'Map interactive',
  },
  id: {
    brand: 'Malang Atlas',
    navExplore: 'Jelajah',
    navMap: 'Peta Langsung',
    navGems: 'Hidden Gem',
    navItinerary: 'Rencana',
    installApp: 'Pasang Aplikasi',
    installIos: 'Pasang di iOS',
    signIn: 'Masuk',
    signOut: 'Keluar',
    heroTitle: 'Jelajahi Kota Malang, Batu & karya lokal',
    heroSubtitle: 'Direktori lokal kafe, hotel heritage, air terjun, dan UMKM Malang Raya lengkap dengan navigasi GPS, pin hidden gem, serta mode offline.',
    heroCta: 'Jelajahi direktori',
    heroMapCta: 'Buka peta langsung',
    searchPlaceholder: 'Cari kafe, bakso, batik UMKM, coban air terjun...',
    searchButton: 'Cari',
    catAll: 'Semua',
    catCafe: 'Kafe',
    catHotel: 'Hotel',
    catAttraction: 'Wisata',
    catUmkm: 'UMKM',
    filterArea: 'Wilayah',
    filterMinRating: 'Rating',
    filterOpenNow: 'Buka sekarang',
    anyRating: 'Semua rating',
    loadingPlaces: 'Memuat lokasi langsung di sekitar Malang...',
    noPlacesFound: 'Tidak ada lokasi yang cocok dengan filter.',
    noPlacesHint: 'Coba ubah kata kunci, wilayah, atau turunkan batas rating.',
    placesError: 'Gagal memuat lokasi langsung. Periksa koneksi atau gunakan Mode Offline.',
    retry: 'Coba lagi',
    openNow: 'Buka',
    closedNow: 'Tutup',
    reviews: 'ulasan',
    addToRoute: 'Tambah rute',
    inRoute: 'Di rute',
    saveGem: 'Simpan gem',
    saved: 'Tersimpan',
    viewDetails: 'Detail',
    close: 'Tutup',
    directions: 'Rute ke sini',
    writeReview: 'Bagikan ulasan pengunjung',
    reviewPlaceholder: 'Apa yang berkesan? Bagikan tips harga, parkir, atau jam terbaik...',
    submitReview: 'Kirim ulasan',
    signInToReview: 'Masuk dengan Google untuk menulis ulasan komunitas.',
    communityReviews: 'Ulasan pengunjung',
    googleReviews: 'Ulasan Google',
    noCommunityReviews: 'Belum ada ulasan komunitas. Jadilah yang pertama berbagi tips.',
    dropPinMode: 'Tandai hidden gem',
    dropPinActive: 'Ketuk peta untuk pin',
    dropPinHint: 'Klik di mana saja pada peta untuk menyimpan spot rahasia, warung, atau area parkir.',
    gpsTrack: 'Mulai GPS',
    gpsStop: 'Hentikan GPS',
    gpsCenter: 'Pusatkan GPS',
    gpsAccuracy: 'Akurasi',
    routePlanner: 'Perencana rute',
    routeEmpty: 'Tambahkan minimal 2 tempat atau pin untuk membuat rute.',
    routeCalculate: 'Perbarui rute',
    routeClear: 'Hapus',
    routeDistance: 'Jarak',
    routeDuration: 'Est. waktu',
    modeDrive: 'Mobil',
    modeWalk: 'Jalan',
    modeBike: 'Motor',
    useMyLocation: 'Mulai dari GPS',
    customPinTitle: 'Simpan pin peta',
    pinName: 'Nama lokasi',
    pinArea: 'Kecamatan / Area',
    pinCategory: 'Kategori',
    pinNote: 'Catatan offline',
    markHiddenGem: 'Tandai sebagai hidden gem',
    savePin: 'Simpan pin',
    cancel: 'Batal',
    delete: 'Hapus',
    savedGemsTitle: 'Hidden gem & pin tersimpan',
    savedGemsSubtitle: 'Koleksi pribadi kafe favorit, sentra UMKM, dan spot tersembunyi Anda, siap dibuka saat offline.',
    noSavedGems: 'Belum ada gem tersimpan.',
    noSavedGemsHint: 'Simpan bisnis dari direktori atau jatuhkan pin di Peta Langsung.',
    offlineReady: 'Siap offline',
    offlineBadge: 'Mode Offline',
    onlineBadge: 'Online',
    offlineBanner: 'Mode Offline — Menampilkan pin, catatan, rencana perjalanan, dan kompas GPS tersimpan.',
    offlineToggle: 'Tampilan offline',
    offlineMapTitle: 'Kompas GPS & Titik Waypoint Offline',
    offlineMapSubtitle: 'Berfungsi tanpa sinyal di Tumpang, Bromo, atau dataran tinggi Batu memakai koordinat tersimpan & GPS perangkat.',
    offlineCacheNow: 'Simpan cadangan offline',
    offlineCachedAt: 'Sinkronisasi offline terakhir',
    offlineModeNote: 'Hanya pin pribadi, catatan, dan itinerary Anda yang disimpan di perangkat untuk mode offline.',
    itineraryTitle: 'Perencana itinerary personal',
    itinerarySubtitle: 'Susun rute Malang Raya yang realistis sesuai jumlah hari, anggaran IDR, dan minat Anda.',
    daysLabel: 'Durasi trip',
    budgetLabel: 'Anggaran',
    budgetBackpacker: 'Hemat',
    budgetComfort: 'Nyaman',
    budgetBoutique: 'Butik',
    paceLabel: 'Ritme',
    paceRelaxed: 'Santai',
    paceBalanced: 'Seimbang',
    pacePacked: 'Padat',
    interestsLabel: 'Minat',
    includeSavedGems: 'Sertakan gem tersimpan',
    generateItinerary: 'Buat itinerary',
    generatingItinerary: 'Menyusun rute Malang Anda...',
    saveItinerary: 'Simpan rencana',
    itinerarySaved: 'Tersimpan di rencana',
    savedItinerariesTitle: 'Itinerary tersimpan',
    findOnMap: 'Cari di peta',
    transportTip: 'Transportasi',
    offlineTip: 'Persiapan offline',
    estimatedTotal: 'Perkiraan biaya',
    footerNote: 'Malang Atlas — Panduan lokal Kota Malang, Batu, dan Jawa Timur. Data peta tunduk pada Persyaratan Layanan Google Maps Platform.',
    signedInAs: 'Masuk sebagai',
    localModeHint: 'Disimpan di perangkat ini. Masuk untuk sinkronisasi antar perangkat.',
    iosInstallTitle: 'Pasang Malang Atlas di iPhone / iPad',
    iosInstallSteps: 'Ketuk tombol Bagikan di Safari, lalu pilih Tambah ke Layar Utama.',
    categoryHighlights: 'Jelajah Malang per kategori',
    exploreCategory: 'Lihat',
    noCoordinatesError: 'Izin lokasi ditolak atau tidak tersedia. Aktifkan GPS untuk melacak posisi.',
    quotaWarningPrefix: 'Kuota Google Maps Platform tercapai. Jika Anda pemilik aplikasi, kunjungi ',
    quotaWarningLink: 'situs pengembang peta',
    quotaWarningSuffix: ' untuk memperbarui akun Anda.',
    mapTapToInteract: 'Ketuk peta untuk interaksi',
    mapClickToInteract: 'Klik peta untuk interaksi',
    mapScrollUnlockedHint: 'Geser halaman tetap bebas sebelum masuk mode peta',
    mapExitInteraction: 'Keluar mode peta',
    mapExitHintDesktop: 'Tekan Esc atau klik di luar peta untuk lanjut scroll',
    mapInteractiveActive: 'Mode interaksi aktif',
  },
  ja: {
    brand: 'Malang Atlas',
    navExplore: '探索',
    navMap: 'ライブ地図',
    navGems: '穴場ピン',
    navItinerary: '旅程',
    installApp: 'アプリ追加',
    installIos: 'iOSで追加',
    signIn: 'ログイン',
    signOut: 'ログアウト',
    heroTitle: 'マラン市・バトゥ高原と地域クラフトを巡る',
    heroSubtitle: 'カフェ、ヘリテージホテル、滝、地元UMKM工房をGPSナビ・穴場ピン・オフライン対応で探索できます。',
    heroCta: 'スポットを探す',
    heroMapCta: '地図を開く',
    searchPlaceholder: 'カフェ、バクソ、バティック、滝を検索...',
    searchButton: '検索',
    catAll: 'すべて',
    catCafe: 'カフェ',
    catHotel: 'ホテル',
    catAttraction: '観光地',
    catUmkm: 'UMKM',
    filterArea: 'エリア',
    filterMinRating: '評価',
    filterOpenNow: '営業中',
    anyRating: 'すべて',
    loadingPlaces: 'マラン周辺のスポットを取得中...',
    noPlacesFound: '条件に合うスポットが見つかりません。',
    noPlacesHint: '検索語やエリア、最低評価を変更してお試しください。',
    placesError: 'ライブ地図データを読み込めません。通信状況を確認するかオフライン表示に切り替えてください。',
    retry: '再試行',
    openNow: '営業中',
    closedNow: '営業時間外',
    reviews: '件',
    addToRoute: 'ルート追加',
    inRoute: '追加済み',
    saveGem: '保存',
    saved: '保存済み',
    viewDetails: '詳細',
    close: '閉じる',
    directions: 'ここへナビ',
    writeReview: 'レビューを投稿',
    reviewPlaceholder: '価格帯、駐車場、おすすめ時間帯などのヒントを共有しましょう...',
    submitReview: '投稿する',
    signInToReview: 'レビュー投稿にはGoogleログインが必要です。',
    communityReviews: '旅行者レビュー',
    googleReviews: 'Googleレビュー',
    noCommunityReviews: 'まだレビューがありません。最初のヒントを投稿しましょう。',
    dropPinMode: '穴場ピンを刺す',
    dropPinActive: '地図をタップ',
    dropPinHint: '地図上の任意の場所をクリックして、隠れた絶景や屋台を記録できます。',
    gpsTrack: 'GPS開始',
    gpsStop: 'GPS停止',
    gpsCenter: '現在地へ',
    gpsAccuracy: '精度',
    routePlanner: 'ルート計画',
    routeEmpty: 'ルートを作成するには2件以上のスポットを追加してください。',
    routeCalculate: 'ルート更新',
    routeClear: 'クリア',
    routeDistance: '距離',
    routeDuration: '所要時間',
    modeDrive: '車',
    modeWalk: '徒歩',
    modeBike: 'バイク',
    useMyLocation: '現在地から',
    customPinTitle: 'ピンを保存',
    pinName: 'スポット名',
    pinArea: '地区',
    pinCategory: 'カテゴリ',
    pinNote: 'オフラインメモ',
    markHiddenGem: '穴場としてマーク',
    savePin: '保存する',
    cancel: 'キャンセル',
    delete: '削除',
    savedGemsTitle: '保存済みスポット・穴場ピン',
    savedGemsSubtitle: 'お気に入りのカフェ、工房、秘密の展望台をオフラインでも確認できます。',
    noSavedGems: '保存されたスポットはありません。',
    noSavedGemsHint: 'ディレクトリで保存するか、ライブ地図でピンを追加してください。',
    offlineReady: 'オフライン対応',
    offlineBadge: 'オフライン中',
    onlineBadge: 'オンライン',
    offlineBanner: 'オフラインモード — 保存済みのピン、メモ、旅程、GPSコンパスを表示しています。',
    offlineToggle: 'オフライン表示',
    offlineMapTitle: 'オフラインGPSコンパス',
    offlineMapSubtitle: 'ブロモ山やバトゥ高原など電波が届きにくい場所でも、保存済み座標と端末GPSで方位を確認できます。',
    offlineCacheNow: '今すぐ保存',
    offlineCachedAt: '最終同期',
    offlineModeNote: 'オフライン用に保存されるのはご自身のピン・メモ・旅程のみです。',
    itineraryTitle: 'パーソナライズ旅程プランナー',
    itinerarySubtitle: '日数、IDR予算、興味に合わせてマラン周辺の効率的な日程を作成します。',
    daysLabel: '日数',
    budgetLabel: '予算',
    budgetBackpacker: 'バックパッカー',
    budgetComfort: 'スタンダード',
    budgetBoutique: 'ブティック',
    paceLabel: 'ペース',
    paceRelaxed: 'ゆったり',
    paceBalanced: 'バランス',
    pacePacked: '充実',
    interestsLabel: '興味・テーマ',
    includeSavedGems: '保存した穴場を含める',
    generateItinerary: '旅程を作成',
    generatingItinerary: 'マランの旅程を作成中...',
    saveItinerary: '旅程を保存',
    itinerarySaved: '保存されました',
    savedItinerariesTitle: '保存済みの旅程',
    findOnMap: '地図で探す',
    transportTip: '移動のヒント',
    offlineTip: 'オフライン準備',
    estimatedTotal: '概算予算',
    footerNote: 'Malang Atlas — マラン市・バトゥ・東ジャワ旅行者向けガイド。地図データはGoogle Maps Platform利用規約に従います。',
    signedInAs: 'ログイン中',
    localModeHint: 'この端末に保存されています。ログインすると同期されます。',
    iosInstallTitle: 'iPhone / iPadに追加',
    iosInstallSteps: 'Safariの共有ボタンをタップし、「ホーム画面に追加」を選択してください。',
    categoryHighlights: 'カテゴリから探す',
    exploreCategory: '見る',
    noCoordinatesError: '位置情報の許可がないためGPSを利用できません。',
    quotaWarningPrefix: 'Google Maps Platformのクォータに達しました。アプリ所有者は ',
    quotaWarningLink: 'Maps開発者サイト',
    quotaWarningSuffix: ' でアカウント設定をご確認ください。',
    mapTapToInteract: 'タップして地図を操作',
    mapClickToInteract: 'クリックして地図を操作',
    mapScrollUnlockedHint: '操作モードに入るまでページスクロールを妨げません',
    mapExitInteraction: '操作を終了',
    mapExitHintDesktop: 'Escキーまたは地図外をクリックしてスクロールに戻る',
    mapInteractiveActive: '地図操作中',
  },
  zh: {
    brand: 'Malang Atlas',
    navExplore: '探索',
    navMap: '实时地图',
    navGems: '秘境图钉',
    navItinerary: '行程',
    installApp: '安装应用',
    installIos: '在 iOS 安装',
    signIn: '登录',
    signOut: '退出',
    heroTitle: '探索玛琅市、巴图高地与本地手作',
    heroSubtitle: '一站式浏览咖啡馆、复古酒店、火山瀑布与本地 UMKM 工坊，支持 GPS 导航、秘境标记与离线模式。',
    heroCta: '浏览名录',
    heroMapCta: '打开地图',
    searchPlaceholder: '搜索咖啡馆、肉丸汤、蜡染工坊、瀑布...',
    searchButton: '搜索',
    catAll: '全部',
    catCafe: '咖啡馆',
    catHotel: '酒店',
    catAttraction: '景点',
    catUmkm: '本地工坊',
    filterArea: '区域',
    filterMinRating: '评分',
    filterOpenNow: '营业中',
    anyRating: '不限评分',
    loadingPlaces: '正在加载玛琅实时地点...',
    noPlacesFound: '未找到符合筛选条件的地点。',
    noPlacesHint: '请尝试更换关键词、区域或降低评分要求。',
    placesError: '暂时无法加载实时地点，请检查网络或切换至离线模式。',
    retry: '重试',
    openNow: '营业中',
    closedNow: '已打烊',
    reviews: '条评价',
    addToRoute: '加入路线',
    inRoute: '已在路线中',
    saveGem: '收藏',
    saved: '已收藏',
    viewDetails: '详情',
    close: '关闭',
    directions: '规划路线',
    writeReview: '发表游客评价',
    reviewPlaceholder: '分享消费水平、停车便利度或最佳造访时间...',
    submitReview: '发布评价',
    signInToReview: '请使用 Google 登录以发表社区评价。',
    communityReviews: '游客评价',
    googleReviews: 'Google 评价',
    noCommunityReviews: '暂无社区评价，欢迎分享您的第一条建议。',
    dropPinMode: '标记秘境图钉',
    dropPinActive: '点击地图放置图钉',
    dropPinHint: '点击地图任意位置即可收藏隐藏观景点、小店或停车位。',
    gpsTrack: '开启 GPS',
    gpsStop: '停止 GPS',
    gpsCenter: '回到当前位置',
    gpsAccuracy: '精度',
    routePlanner: '路线规划',
    routeEmpty: '请至少添加 2 个地点或图钉来规划路线。',
    routeCalculate: '更新路线',
    routeClear: '清空',
    routeDistance: '距离',
    routeDuration: '预计时间',
    modeDrive: '驾车',
    modeWalk: '步行',
    modeBike: '摩托',
    useMyLocation: '从 GPS 出发',
    customPinTitle: '保存自定义图钉',
    pinName: '地点名称',
    pinArea: '区域',
    pinCategory: '分类',
    pinNote: '离线备注',
    markHiddenGem: '设为秘境地点',
    savePin: '保存图钉',
    cancel: '取消',
    delete: '删除',
    savedGemsTitle: '已收藏的秘境与图钉',
    savedGemsSubtitle: '您收藏的咖啡馆、本地工坊和私房观景点，可离线查看。',
    noSavedGems: '尚未收藏任何地点。',
    noSavedGemsHint: '在名录中收藏商家，或在实时地图中点击放置秘境图钉。',
    offlineReady: '支持离线',
    offlineBadge: '离线模式',
    onlineBadge: '在线',
    offlineBanner: '离线模式 — 当前显示您已缓存的图钉、备注、行程和 GPS 指南针。',
    offlineToggle: '离线视图',
    offlineMapTitle: '离线 GPS 与航点指南针',
    offlineMapSubtitle: '在布罗莫山或巴图高地信号较弱时，仍可使用设备 GPS 查看已保存地点的方位与距离。',
    offlineCacheNow: '立即离线备份',
    offlineCachedAt: '上次离线同步',
    offlineModeNote: '仅在本地缓存您个人的图钉、备注与行程。',
    itineraryTitle: '个性化行程规划',
    itinerarySubtitle: '根据天数、印尼盾预算和兴趣偏好，生成按片区组织的玛琅路线。',
    daysLabel: '出行天数',
    budgetLabel: '预算等级',
    budgetBackpacker: '穷游背包',
    budgetComfort: '舒适休闲',
    budgetBoutique: '精品度假',
    paceLabel: '行程节奏',
    paceRelaxed: '轻松',
    paceBalanced: '适中',
    pacePacked: '充实',
    interestsLabel: '兴趣标签',
    includeSavedGems: '包含我的收藏秘境',
    generateItinerary: '生成行程',
    generatingItinerary: '正在规划您的玛琅路线...',
    saveItinerary: '保存行程',
    itinerarySaved: '已保存到行程',
    savedItinerariesTitle: '已保存的行程',
    findOnMap: '在地图查找',
    transportTip: '交通建议',
    offlineTip: '离线准备',
    estimatedTotal: '预估预算',
    footerNote: 'Malang Atlas — 专为玛琅市、巴图及东爪哇旅行者打造。地图数据遵循 Google Maps Platform 服务条款。',
    signedInAs: '已登录',
    localModeHint: '已保存在当前设备，登录后可跨设备同步。',
    iosInstallTitle: '在 iPhone / iPad 安装',
    iosInstallSteps: '点击 Safari 的分享按钮，然后选择“添加到主屏幕”。',
    categoryHighlights: '按分类探索玛琅',
    exploreCategory: '浏览',
    noCoordinatesError: '无法获取位置信息，请启用 GPS 权限。',
    quotaWarningPrefix: '已达到 Google Maps Platform 配额上限。如果您是应用所有者，请访问 ',
    quotaWarningLink: 'Maps 开发者站点',
    quotaWarningSuffix: ' 了解账户更新方式。',
    mapTapToInteract: '点击地图开始操作',
    mapClickToInteract: '点击地图开始操作',
    mapScrollUnlockedHint: '进入交互模式前，页面可自由上下滑动',
    mapExitInteraction: '退出地图操作',
    mapExitHintDesktop: '按 Esc 或点击地图外即可继续浏览页面',
    mapInteractiveActive: '地图交互中',
  },
};

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'id', label: 'ID' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
];
