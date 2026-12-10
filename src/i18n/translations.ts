import type { AppLanguage } from '../types';

export interface TranslationSet {
  brandName: string;
  navCreate: string;
  navQueue: string;
  navAgency: string;
  navSettings: string;
  signInGoogle: string;
  signOut: string;
  installApp: string;
  installIOS: string;
  iosModalTitle: string;
  iosStep1: string;
  iosStep2: string;
  close: string;
  offlineBanner: string;
  workspaceSignedOutHint: string;

  // Create & Schedule View
  createTitle: string;
  createSubtitle: string;
  mediaSectionTitle: string;
  pickFromComputer: string;
  pickFromDrive: string;
  pasteDriveLink: string;
  applyDriveLink: string;
  importFromDocs: string;
  importFromGmail: string;
  showcaseSamples: string;
  removeMedia: string;
  captionLabel: string;
  captionPlaceholder: string;
  appendContactFooterBtn: string;
  quickPolishBtn: string;
  quickShortenBtn: string;
  quickTranslateLabel: string;
  scheduleDateTimeLabel: string;
  presetTonight: string;
  presetTomorrowMorning: string;
  presetTomorrowEvening: string;
  publishNowBtn: string;
  schedulePostBtn: string;
  saveDraftBtn: string;
  previewTitle: string;
  previewModeTelegram: string;
  previewModeFeed: string;
  previewEmptyMedia: string;
  charsCount: string;
  sendByEmailBtn: string;

  // Queue & Calendar View
  queueTitle: string;
  queueSubtitle: string;
  filterAll: string;
  filterScheduled: string;
  filterSent: string;
  filterFailed: string;
  filterDraft: string;
  emptyQueueTitle: string;
  emptyQueueDesc: string;
  emptyQueueAction: string;
  publishPostNow: string;
  retryPost: string;
  deletePost: string;
  duplicatePost: string;
  editInComposer: string;
  statusScheduled: string;
  statusSent: string;
  statusFailed: string;
  statusDraft: string;
  msgIdPrefix: string;
  scheduledForLabel: string;
  sentAtLabel: string;

  // Agency AI View
  agencyTitle: string;
  agencySubtitle: string;
  agencyProfileHeading: string;
  agencyNameLabel: string;
  agencyDescLabel: string;
  agencyServicesLabel: string;
  addServicePlaceholder: string;
  addServiceBtn: string;
  targetAudienceLabel: string;
  toneLabel: string;
  whatsappLabel: string;
  telegramHandleLabel: string;
  instagramHandleLabel: string;
  tiktokHandleLabel: string;
  bookingUrlLabel: string;
  autoAppendFooterLabel: string;
  saveProfileBtn: string;
  savedNotice: string;
  publishingNowNotice: string;
  schedulerCaveatNotice: string;
  missedScheduleNotice: string;
  openSettingsBtn: string;
  viewQueueBtn: string;

  aiGeneratorHeading: string;
  postGoalLabel: string;
  goalDaily: string;
  goalYandex: string;
  goalFlash: string;
  goalTip: string;
  goalCruise: string;
  postTopicLabel: string;
  postTopicPlaceholder: string;
  postLangLabel: string;
  generatePostBtn: string;
  useInComposerBtn: string;
  yandexTipLabel: string;

  campaignPlannerHeading: string;
  campaignPlannerSubtitle: string;
  campaignBriefLabel: string;
  campaignBriefPlaceholder: string;
  campaignDaysLabel: string;
  planCampaignBtn: string;
  queueAllDaysBtn: string;

  // Settings View
  settingsTitle: string;
  settingsSubtitle: string;
  botTokenLabel: string;
  botTokenHint: string;
  channelIdLabel: string;
  channelIdHint: string;
  saveBotSettingsBtn: string;
  testConnectionBtn: string;
  sendTestPostBtn: string;
  connectionVerified: string;
  workspaceSectionTitle: string;
  workspaceConnectedDesc: string;
  workspaceDisconnectedDesc: string;
  contactsHeading: string;
  loadContactsBtn: string;

  // Modals & Confirmations
  driveModalTitle: string;
  docsModalTitle: string;
  gmailModalTitle: string;
  emailConfirmTitle: string;
  emailRecipientLabel: string;
  emailSubjectLabel: string;
  emailBodyLabel: string;
  emailConfirmWarning: string;
  confirmSendEmailBtn: string;
  cancelBtn: string;
  loadingText: string;
  noItemsFound: string;
}

export const TRANSLATIONS: Record<AppLanguage, TranslationSet> = {
  en: {
    brandName: 'Sindbad',
    navCreate: 'Create',
    navQueue: 'Queue',
    navAgency: 'Agency AI',
    navSettings: 'Settings',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    iosModalTitle: 'Install Sindbad on iPhone / iPad',
    iosStep1: '1. Tap the Share button in the Safari toolbar.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
    offlineBanner: 'Offline mode — showing cached workspace data.',
    workspaceSignedOutHint:
      'Settings, footer, and queue items save automatically in this browser.',

    createTitle: 'Create & Schedule Post',
    createSubtitle: 'Pick media from your computer or Google Drive, write or generate copy, and publish to Telegram.',
    mediaSectionTitle: 'Media Source',
    pickFromComputer: 'Upload from Computer',
    pickFromDrive: 'Google Drive',
    pasteDriveLink: 'Paste Google Drive file link or ID...',
    applyDriveLink: 'Load',
    importFromDocs: 'Google Docs',
    importFromGmail: 'Gmail Offers',
    showcaseSamples: 'Travel Samples',
    removeMedia: 'Remove Media',
    captionLabel: 'Post Caption',
    captionPlaceholder: 'Write an inviting travel update, tour highlight, or seasonal offer...',
    appendContactFooterBtn: 'Append Contact Footer',
    quickPolishBtn: 'Polish',
    quickShortenBtn: 'Shorten',
    quickTranslateLabel: 'Translate',
    scheduleDateTimeLabel: 'Schedule Date & Time',
    presetTonight: 'Tonight 19:30',
    presetTomorrowMorning: 'Tomorrow 10:00',
    presetTomorrowEvening: 'Tomorrow 19:00',
    publishNowBtn: 'Publish Now',
    schedulePostBtn: 'Schedule Post',
    saveDraftBtn: 'Save Draft',
    previewTitle: 'Channel Preview',
    previewModeTelegram: 'Telegram Post',
    previewModeFeed: 'Social Card',
    previewEmptyMedia: 'Text-only Telegram broadcast',
    charsCount: 'chars',
    sendByEmailBtn: 'Email via Gmail',

    queueTitle: 'Calendar & Delivery Queue',
    queueSubtitle: 'Track upcoming scheduled posts, published Telegram messages, and delivery errors.',
    filterAll: 'All',
    filterScheduled: 'Scheduled',
    filterSent: 'Sent',
    filterFailed: 'Failed',
    filterDraft: 'Drafts',
    emptyQueueTitle: 'No posts in this view yet',
    emptyQueueDesc: 'Create a scheduled travel offer or generate a campaign post to populate your channel queue.',
    emptyQueueAction: 'Create First Post',
    publishPostNow: 'Publish Now',
    retryPost: 'Retry',
    deletePost: 'Delete',
    duplicatePost: 'Duplicate',
    editInComposer: 'Edit',
    statusScheduled: 'Scheduled',
    statusSent: 'Sent',
    statusFailed: 'Failed',
    statusDraft: 'Draft',
    msgIdPrefix: 'Message ID',
    scheduledForLabel: 'Scheduled',
    sentAtLabel: 'Sent',

    agencyTitle: 'Agency Identity & AI Studio',
    agencySubtitle: 'Define your travel brand voice and contact footer, then generate daily Telegram & Yandex ad posts.',
    agencyProfileHeading: 'Agency Profile & Contact Footer',
    agencyNameLabel: 'Agency Name',
    agencyDescLabel: 'Services & Story',
    agencyServicesLabel: 'Core Services',
    addServicePlaceholder: 'Add a service (e.g., VIP Airport Transfer)...',
    addServiceBtn: 'Add',
    targetAudienceLabel: 'Target Audience',
    toneLabel: 'Brand Tone',
    whatsappLabel: 'WhatsApp Number',
    telegramHandleLabel: 'Telegram Contact (Number or @handle)',
    instagramHandleLabel: 'Instagram Handle',
    tiktokHandleLabel: 'TikTok Handle',
    bookingUrlLabel: 'Website / Booking Link',
    autoAppendFooterLabel: 'Automatically append contact footer (WhatsApp, Telegram, Instagram, TikTok) to AI posts',
    saveProfileBtn: 'Save Agency Profile',
    savedNotice: 'Saved',
    publishingNowNotice: 'Publishing post to Telegram...',
    schedulerCaveatNotice:
      'Browser preview note: scheduled posts auto-send while this tab and preview session stay open. If the browser closes or sleeps, overdue posts stay in Queue for 1-click Publish Now.',
    missedScheduleNotice:
      'Scheduled time passed while the browser was closed. Click Publish Now to send immediately.',
    openSettingsBtn: 'Open Settings',
    viewQueueBtn: 'View Queue',

    aiGeneratorHeading: 'Generate Agency Post',
    postGoalLabel: 'Post Objective',
    goalDaily: 'Daily Engagement',
    goalYandex: 'Yandex Ad Landing Offer',
    goalFlash: 'Transfer / Hotel Deal',
    goalTip: 'Local Travel Tip',
    goalCruise: 'Cruise & Yacht Tour',
    postTopicLabel: 'Destination or Offer Focus',
    postTopicPlaceholder: 'e.g., Sunset Bosphorus dinner cruise with VIP hotel pickup',
    postLangLabel: 'Post Language',
    generatePostBtn: 'Generate Agency Post',
    useInComposerBtn: 'Open in Composer',
    yandexTipLabel: 'Yandex Ad Tip',

    campaignPlannerHeading: 'Multi-Day Campaign Strategist',
    campaignPlannerSubtitle: 'Deep-thinking planner for cohesive daily Telegram posts aligned with Yandex Direct campaigns.',
    campaignBriefLabel: 'Campaign Objective',
    campaignBriefPlaceholder: 'e.g., 5-day Istanbul & Cappadocia summer bundle targeting Russian & Gulf families',
    campaignDaysLabel: 'Duration (Days)',
    planCampaignBtn: 'Build Campaign Plan',
    queueAllDaysBtn: 'Schedule All Posts',

    settingsTitle: 'Bot & Workspace Settings',
    settingsSubtitle: 'Connect your Telegram BotFather channel and Google Workspace tools.',
    botTokenLabel: 'Telegram Bot Token',
    botTokenHint: 'Created via @BotFather on Telegram. Stored privately for your account.',
    channelIdLabel: 'Target Channel / Chat ID',
    channelIdHint: 'Use a channel ID like -1001234567890 or @channelusername. Make sure the bot is an admin.',
    saveBotSettingsBtn: 'Save Bot Settings',
    testConnectionBtn: 'Verify Connection',
    sendTestPostBtn: 'Send Test Post',
    connectionVerified: 'Connected',
    workspaceSectionTitle: 'Google Workspace & Contacts',
    workspaceConnectedDesc: 'Google Drive, Docs, Gmail, and Contacts are connected.',
    workspaceDisconnectedDesc: 'Sign in with Google to access Drive media, Docs briefs, Gmail offers, and Contacts.',
    contactsHeading: 'Agency & VIP Contacts',
    loadContactsBtn: 'Load Google Contacts',

    driveModalTitle: 'Select Media from Google Drive',
    docsModalTitle: 'Import Brief from Google Docs',
    gmailModalTitle: 'Import Travel Offer from Gmail',
    emailConfirmTitle: 'Confirm Email Delivery',
    emailRecipientLabel: 'Recipient Email',
    emailSubjectLabel: 'Email Subject',
    emailBodyLabel: 'Message Body',
    emailConfirmWarning: 'Please confirm before sending this email through your connected Gmail account.',
    confirmSendEmailBtn: 'Confirm & Send Email',
    cancelBtn: 'Cancel',
    loadingText: 'Loading...',
    noItemsFound: 'No matching items found.',
  },
  tr: {
    brandName: 'Sindbad',
    navCreate: 'Oluştur',
    navQueue: 'Sıra',
    navAgency: 'Ajans AI',
    navSettings: 'Ayarlar',
    signInGoogle: 'Google ile Giriş Yap',
    signOut: 'Çıkış Yap',
    installApp: 'Uygulamayı Yükle',
    installIOS: 'iOS’a Yükle',
    iosModalTitle: 'Sindbad’ı iPhone / iPad’e Yükle',
    iosStep1: '1. Safari araç çubuğundaki Paylaş düğmesine dokunun.',
    iosStep2: '2. Aşağı kaydırıp Ana Ekrana Ekle seçeneğine dokunun.',
    close: 'Kapat',
    offlineBanner: 'Çevrimdışı mod — önbellekteki veriler gösteriliyor.',
    workspaceSignedOutHint:
      'Ayarlar, iletişim altbilgisi ve sıra bu tarayıcıda otomatik olarak saklanır.',

    createTitle: 'Gönderi Oluştur ve Planla',
    createSubtitle: 'Bilgisayarınızdan veya Google Drive’dan medya seçin, metin hazırlayın ve Telegram’da paylaşın.',
    mediaSectionTitle: 'Medya Kaynağı',
    pickFromComputer: 'Bilgisayardan Yükle',
    pickFromDrive: 'Google Drive',
    pasteDriveLink: 'Google Drive dosya bağlantısı veya ID yapıştırın...',
    applyDriveLink: 'Yükle',
    importFromDocs: 'Google Docs',
    importFromGmail: 'Gmail Teklifleri',
    showcaseSamples: 'Seyahat Örnekleri',
    removeMedia: 'Medyayı Kaldır',
    captionLabel: 'Gönderi Metni',
    captionPlaceholder: 'İlgi çekici bir tur, transfer veya sezonluk seyahat teklifi yazın...',
    appendContactFooterBtn: 'İletişim Altbilgisi Ekle',
    quickPolishBtn: 'Düzenle',
    quickShortenBtn: 'Kısalt',
    quickTranslateLabel: 'Çevir',
    scheduleDateTimeLabel: 'Planlama Tarih ve Saati',
    presetTonight: 'Bu Akşam 19:30',
    presetTomorrowMorning: 'Yarın 10:00',
    presetTomorrowEvening: 'Yarın 19:00',
    publishNowBtn: 'Hemen Yayınla',
    schedulePostBtn: 'Gönderiyi Planla',
    saveDraftBtn: 'Taslak Kaydet',
    previewTitle: 'Kanal Önizlemesi',
    previewModeTelegram: 'Telegram Gönderisi',
    previewModeFeed: 'Sosyal Kart',
    previewEmptyMedia: 'Yalnızca metin Telegram yayını',
    charsCount: 'karakter',
    sendByEmailBtn: 'Gmail ile Gönder',

    queueTitle: 'Takvim ve Gönderim Sırası',
    queueSubtitle: 'Planlanan gönderileri, yayınlanan Telegram mesajlarını ve hataları takip edin.',
    filterAll: 'Tümü',
    filterScheduled: 'Planlandı',
    filterSent: 'Gönderildi',
    filterFailed: 'Başarısız',
    filterDraft: 'Taslaklar',
    emptyQueueTitle: 'Bu görünümde henüz gönderi yok',
    emptyQueueDesc: 'Kanal sıranızı doldurmak için yeni bir seyahat teklifi planlayın veya Ajans AI ile oluşturun.',
    emptyQueueAction: 'İlk Gönderiyi Oluştur',
    publishPostNow: 'Hemen Yayınla',
    retryPost: 'Tekrar Dene',
    deletePost: 'Sil',
    duplicatePost: 'Kopyala',
    editInComposer: 'Düzenle',
    statusScheduled: 'Planlandı',
    statusSent: 'Gönderildi',
    statusFailed: 'Başarısız',
    statusDraft: 'Taslak',
    msgIdPrefix: 'Mesaj ID',
    scheduledForLabel: 'Planlanan',
    sentAtLabel: 'Gönderim',

    agencyTitle: 'Ajans Kimliği ve AI Stüdyosu',
    agencySubtitle: 'Seyahat markanızın tonunu ve iletişim altbilgisini belirleyin, günlük Telegram ve Yandex reklam içerikleri üretin.',
    agencyProfileHeading: 'Ajans Profili ve İletişim Altbilgisi',
    agencyNameLabel: 'Ajans Adı',
    agencyDescLabel: 'Hizmetler ve Tanıtım',
    agencyServicesLabel: 'Temel Hizmetler',
    addServicePlaceholder: 'Hizmet ekle (ör. VIP Havalimanı Transferi)...',
    addServiceBtn: 'Ekle',
    targetAudienceLabel: 'Hedef Kitle',
    toneLabel: 'Marka Tonu',
    whatsappLabel: 'WhatsApp Numarası',
    telegramHandleLabel: 'Telegram İletişim (Numara veya @kullanici)',
    instagramHandleLabel: 'Instagram Hesabı',
    tiktokHandleLabel: 'TikTok Hesabı',
    bookingUrlLabel: 'Web Sitesi / Rezervasyon Linki',
    autoAppendFooterLabel: 'AI gönderilerinin altına iletişim altbilgisini (WhatsApp, Telegram, Instagram, TikTok) otomatik ekle',
    saveProfileBtn: 'Ajans Profilini Kaydet',
    savedNotice: 'Kaydedildi',
    publishingNowNotice: 'Gönderi Telegram’a yayınlanıyor...',
    schedulerCaveatNotice:
      'Tarayıcı önizleme notu: Planlanan gönderiler bu sekme ve önizleme oturumu açıkken otomatik gönderilir. Tarayıcı kapanırsa süresi geçen gönderiler tek tıkla hemen yayınlanmak üzere Sıra’da kalır.',
    missedScheduleNotice:
      'Tarayıcı kapalıyken planlanan saat geçti. Hemen göndermek için Hemen Yayınla’ya tıklayın.',
    openSettingsBtn: 'Ayarları Aç',
    viewQueueBtn: 'Sırayı Gör',

    aiGeneratorHeading: 'Ajans Gönderisi Oluştur',
    postGoalLabel: 'Gönderi Amacı',
    goalDaily: 'Günlük Etkileşim',
    goalYandex: 'Yandex Reklam Teklifi',
    goalFlash: 'Transfer / Otel Fırsatı',
    goalTip: 'Yerel Seyahat İpucu',
    goalCruise: 'Tekne ve Yat Turu',
    postTopicLabel: 'Destinasyon veya Teklif Odağı',
    postTopicPlaceholder: 'ör. VIP otel transferli Boğaz’da gün batımı akşam yemeği turu',
    postLangLabel: 'Gönderi Dili',
    generatePostBtn: 'Ajans Gönderisi Üret',
    useInComposerBtn: 'Düzenleyicide Aç',
    yandexTipLabel: 'Yandex Reklam İpucu',

    campaignPlannerHeading: 'Çok Günlü Kampanya Stratejisti',
    campaignPlannerSubtitle: 'Yandex Direct reklamlarıyla uyumlu günlük Telegram içerik planı oluşturun.',
    campaignBriefLabel: 'Kampanya Hedefi',
    campaignBriefPlaceholder: 'ör. Rusça ve Arapça konuşan ailelere özel 5 günlük İstanbul ve Kapadokya yaz paketi',
    campaignDaysLabel: 'Süre (Gün)',
    planCampaignBtn: 'Kampanya Planı Oluştur',
    queueAllDaysBtn: 'Tümünü Sıraya Planla',

    settingsTitle: 'Bot ve Workspace Ayarları',
    settingsSubtitle: 'Telegram BotFather kanalınızı ve Google Workspace araçlarınızı bağlayın.',
    botTokenLabel: 'Telegram Bot Token',
    botTokenHint: 'Telegram @BotFather üzerinden alınır. Hesabınızda gizli olarak saklanır.',
    channelIdLabel: 'Hedef Kanal / Sohbet ID',
    channelIdHint: '-1001234567890 biçiminde kanal ID’si veya @kanaladi girin. Botun kanalda yönetici olduğundan emin olun.',
    saveBotSettingsBtn: 'Bot Ayarlarını Kaydet',
    testConnectionBtn: 'Bağlantıyı Doğrula',
    sendTestPostBtn: 'Test Gönderisi At',
    connectionVerified: 'Bağlandı',
    workspaceSectionTitle: 'Google Workspace ve Kişiler',
    workspaceConnectedDesc: 'Google Drive, Docs, Gmail ve Kişiler bağlı.',
    workspaceDisconnectedDesc: 'Drive medyaları, Docs notları, Gmail teklifleri ve Kişiler için Google ile giriş yapın.',
    contactsHeading: 'Ajans ve VIP Kişiler',
    loadContactsBtn: 'Google Kişilerini Yükle',

    driveModalTitle: 'Google Drive’dan Medya Seç',
    docsModalTitle: 'Google Docs’tan Not Aktar',
    gmailModalTitle: 'Gmail’den Seyahat Teklifi Aktar',
    emailConfirmTitle: 'E-posta Gönderimini Onayla',
    emailRecipientLabel: 'Alıcı E-posta',
    emailSubjectLabel: 'E-posta Konusu',
    emailBodyLabel: 'Mesaj İçeriği',
    emailConfirmWarning: 'Bağlı Gmail hesabınız üzerinden bu e-postayı göndermeden önce lütfen onaylayın.',
    confirmSendEmailBtn: 'Onayla ve Gönder',
    cancelBtn: 'İptal',
    loadingText: 'Yükleniyor...',
    noItemsFound: 'Eşleşen öğe bulunamadı.',
  },
  ar: {
    brandName: 'سندباد',
    navCreate: 'إنشاء',
    navQueue: 'الجدول',
    navAgency: 'ذكاء الوكالة',
    navSettings: 'الإعدادات',
    signInGoogle: 'تسجيل الدخول عبر Google',
    signOut: 'تسجيل الخروج',
    installApp: 'تثبيت التطبيق',
    installIOS: 'تثبيت على iOS',
    iosModalTitle: 'تثبيت سندباد على iPhone / iPad',
    iosStep1: '1. اضغط على زر المشاركة في شريط Safari.',
    iosStep2: '2. مرّر للأسفل واختر إضافة إلى الشاشة الرئيسية.',
    close: 'إغلاق',
    offlineBanner: 'وضع عدم الاتصال — يتم عرض البيانات المخزنة مؤقتاً.',
    workspaceSignedOutHint:
      'يتم حفظ الإعدادات وتذييل التواصل وقائمة الانتظار تلقائياً في هذا المتصفح.',

    createTitle: 'إنشاء وجدولة منشور',
    createSubtitle: 'اختر صورة أو فيديو من جهازك أو Google Drive واكتب النص للنشر على تيليجرام.',
    mediaSectionTitle: 'مصدر الوسائط',
    pickFromComputer: 'رفع من الجهاز',
    pickFromDrive: 'Google Drive',
    pasteDriveLink: 'ألصق رابط ملف Google Drive أو المعرّف...',
    applyDriveLink: 'تحميل',
    importFromDocs: 'مستندات Google',
    importFromGmail: 'عروض Gmail',
    showcaseSamples: 'نماذج سفر',
    removeMedia: 'إزالة الوسائط',
    captionLabel: 'نص المنشور',
    captionPlaceholder: 'اكتب عرضاً سياحياً جذاباً أو تفاصيل رحلة أو نصيحة سفر...',
    appendContactFooterBtn: 'إضافة تذييل التواصل',
    quickPolishBtn: 'تحسين',
    quickShortenBtn: 'اختصار',
    quickTranslateLabel: 'ترجمة',
    scheduleDateTimeLabel: 'تاريخ ووقت الجدولة',
    presetTonight: 'الليلة 19:30',
    presetTomorrowMorning: 'غداً 10:00',
    presetTomorrowEvening: 'غداً 19:00',
    publishNowBtn: 'نشر الآن',
    schedulePostBtn: 'جدولة المنشور',
    saveDraftBtn: 'حفظ كمسودة',
    previewTitle: 'معاينة القناة',
    previewModeTelegram: 'منشور تيليجرام',
    previewModeFeed: 'بطاقة اجتماعية',
    previewEmptyMedia: 'بث نصي فقط على تيليجرام',
    charsCount: 'حرف',
    sendByEmailBtn: 'إرسال عبر Gmail',

    queueTitle: 'التقويم وسجل النشر',
    queueSubtitle: 'تابع المنشورات المجدولة والرسائل المنشورة وأي أخطاء في الإرسال.',
    filterAll: 'الكل',
    filterScheduled: 'مجدول',
    filterSent: 'تم الإرسال',
    filterFailed: 'فشل',
    filterDraft: 'مسودات',
    emptyQueueTitle: 'لا توجد منشورات في هذا العرض بعد',
    emptyQueueDesc: 'أنشئ عرض سفر مجدولاً أو ولّد منشوراً بالذكاء الاصطناعي لبدء تشغيل قناتك.',
    emptyQueueAction: 'إنشاء أول منشور',
    publishPostNow: 'نشر الآن',
    retryPost: 'إعادة المحاولة',
    deletePost: 'حذف',
    duplicatePost: 'تكرار',
    editInComposer: 'تعديل',
    statusScheduled: 'مجدول',
    statusSent: 'تم الإرسال',
    statusFailed: 'فشل',
    statusDraft: 'مسودة',
    msgIdPrefix: 'معرّف الرسالة',
    scheduledForLabel: 'مجدول في',
    sentAtLabel: 'أُرسل في',

    agencyTitle: 'هوية الوكالة واستوديو الذكاء الاصطناعي',
    agencySubtitle: 'عرّف خدمات وكالتك وبيانات التواصل وأنشئ منشورات يومية وحملات متوافقة مع إعلانات Yandex.',
    agencyProfileHeading: 'ملف الوكالة وتذييل التواصل',
    agencyNameLabel: 'اسم الوكالة',
    agencyDescLabel: 'الخدمات والوصف',
    agencyServicesLabel: 'الخدمات الأساسية',
    addServicePlaceholder: 'أضف خدمة (مثل: توصيل مطار VIP)...',
    addServiceBtn: 'إضافة',
    targetAudienceLabel: 'الجمهور المستهدف',
    toneLabel: 'أسلوب العلامة التجارية',
    whatsappLabel: 'رقم واتساب',
    telegramHandleLabel: 'تيليجرام للتواصل (رقم أو @معرّف)',
    instagramHandleLabel: 'حساب Instagram',
    tiktokHandleLabel: 'حساب TikTok',
    bookingUrlLabel: 'رابط الموقع أو الحجز',
    autoAppendFooterLabel: 'إرفاق تذييل التواصل (واتساب، تيليجرام، إنستغرام، تيك توك) تلقائياً أسفل منشورات الذكاء الاصطناعي',
    saveProfileBtn: 'حفظ ملف الوكالة',
    savedNotice: 'تم الحفظ',
    publishingNowNotice: 'جارٍ نشر المنشور إلى تيليجرام...',
    schedulerCaveatNotice:
      'ملاحظة المعاينة: تُرسل المنشورات المجدولة تلقائياً ما دامت هذه الصفحة مفتوحة. إذا أُغلق المتصفح تبقى المنشورات المتأخرة في الجدول للنشر الفوري بنقرة واحدة.',
    missedScheduleNotice:
      'فات وقت الجدولة أثناء إغلاق المتصفح. اضغط نشر الآن للإرسال فوراً.',
    openSettingsBtn: 'فتح الإعدادات',
    viewQueueBtn: 'عرض الجدول',

    aiGeneratorHeading: 'توليد منشور للوكالة',
    postGoalLabel: 'هدف المنشور',
    goalDaily: 'تفاعل يومي',
    goalYandex: 'عرض حملة Yandex',
    goalFlash: 'صفقة نقل / فندق',
    goalTip: 'نصيحة سفر محلية',
    goalCruise: 'جولة بحرية ويخت',
    postTopicLabel: 'الوجهة أو العرض',
    postTopicPlaceholder: 'مثال: رحلة عشاء غروب في البوسفور مع توصيل من الفندق',
    postLangLabel: 'لغة المنشور',
    generatePostBtn: 'توليد منشور الوكالة',
    useInComposerBtn: 'فتح في المحرر',
    yandexTipLabel: 'نصيحة Yandex',

    campaignPlannerHeading: 'مخطط الحملات متعدد الأيام',
    campaignPlannerSubtitle: 'تخطيط عميق لسلسلة منشورات يومية مترابطة لدعم إعلانات Yandex Direct.',
    campaignBriefLabel: 'هدف الحملة',
    campaignBriefPlaceholder: 'مثال: باقة صيفية 5 أيام إسطنبول وكبادوكيا للعائلات',
    campaignDaysLabel: 'المدة (أيام)',
    planCampaignBtn: 'إنشاء خطة الحملة',
    queueAllDaysBtn: 'جدولة جميع المنشورات',

    settingsTitle: 'إعدادات البوت و Workspace',
    settingsSubtitle: 'اربط بوت Telegram BotFather وأدوات Google Workspace الخاصة بوكالتك.',
    botTokenLabel: 'رمز بوت تيليجرام (Bot Token)',
    botTokenHint: 'يتم إنشاؤه عبر @BotFather في تيليجرام ويُحفظ بشكل خاص لحسابك.',
    channelIdLabel: 'معرّف القناة أو المحادثة',
    channelIdHint: 'استخدم معرّف مثل -1001234567890 أو @channelname مع التأكد من تعيين البوت مشرفاً.',
    saveBotSettingsBtn: 'حفظ إعدادات البوت',
    testConnectionBtn: 'اختبار الاتصال',
    sendTestPostBtn: 'إرسال منشور تجريبي',
    connectionVerified: 'متصل',
    workspaceSectionTitle: 'Google Workspace وجهات الاتصال',
    workspaceConnectedDesc: 'تم ربط Google Drive وDocs وGmail وجهات الاتصال.',
    workspaceDisconnectedDesc: 'سجّل الدخول عبر Google للوصول إلى ملفات Drive وDocs وGmail وجهات الاتصال.',
    contactsHeading: 'جهات اتصال الوكالة والعملاء',
    loadContactsBtn: 'تحميل جهات اتصال Google',

    driveModalTitle: 'اختيار وسائط من Google Drive',
    docsModalTitle: 'استيراد نص من Google Docs',
    gmailModalTitle: 'استيراد عرض سفر من Gmail',
    emailConfirmTitle: 'تأكيد إرسال البريد الإلكتروني',
    emailRecipientLabel: 'البريد المستلم',
    emailSubjectLabel: 'موضوع الرسالة',
    emailBodyLabel: 'نص الرسالة',
    emailConfirmWarning: 'يرجى التأكد والموافقة قبل إرسال هذا البريد عبر حساب Gmail المتصل.',
    confirmSendEmailBtn: 'تأكيد وإرسال',
    cancelBtn: 'إلغاء',
    loadingText: 'جارٍ التحميل...',
    noItemsFound: 'لم يتم العثور على عناصر مطابقة.',
  },
};
