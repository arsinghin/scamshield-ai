import type { LanguageCode } from '../../shared/types.ts';

export interface UiStrings {
  brand: string;
  navScanner: string;
  navRecovery: string;
  navQuiz: string;
  navTrends: string;
  navPlaybook: string;
  navEmergencyCta: string;
  heroTitle: string;
  heroSubtitle: string;
  tabText: string;
  tabUrl: string;
  tabScreenshot: string;
  tabEmail: string;
  placeholderText: string;
  placeholderUrl: string;
  placeholderEmail: string;
  uploadPrompt: string;
  uploadSub: string;
  scanButton: string;
  scanningLabel: string;
  clearButton: string;
  tryExampleHeading: string;
  privacyShieldTitle: string;
  privacyShieldActive: string;
  privacyShieldOff: string;
  privacyZeroStorage: string;
  redactedPreviewLabel: string;
  groundingLabel: string;
  familyModeLabel: string;
  familyModeActiveHint: string;
  shareFamilyButton: string;
  copiedToast: string;
  verdictSafe: string;
  verdictSuspicious: string;
  verdictLikelyScam: string;
  verdictDangerous: string;
  evidenceTitle: string;
  evidenceHint: string;
  redFlagsTitle: string;
  tacticsTitle: string;
  actNowTitle: string;
  avoidTitle: string;
  verifySafelyTitle: string;
  suggestedReplyTitle: string;
  reportingTitle: string;
  saferAltTitle: string;
  downloadPng: string;
  printPdf: string;
  emergencyShortcut: string;
  recoveryTitle: string;
  recoverySubtitle: string;
  quizTitle: string;
  quizSubtitle: string;
  trendsTitle: string;
  trendsSubtitle: string;
  playbookTitle: string;
  playbookSubtitle: string;
  backendConnected: string;
  backendOffline: string;
  backendUnconfigured: string;
  serverNotConfiguredTitle: string;
  serverNotConfiguredDesc: string;
}

export const TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  en: {
    brand: 'ScamShield AI',
    navScanner: 'Scanner',
    navRecovery: 'Recovery',
    navQuiz: 'Scam IQ',
    navTrends: 'History & Trends',
    navPlaybook: 'Playbook',
    navEmergencyCta: 'Emergency Help',
    heroTitle: 'Check any message, link, or screenshot before you click or pay.',
    heroSubtitle:
      'Instant local heuristics paired with explainable AI highlight every hidden red flag and tell you exactly what to do next.',
    tabText: 'Paste text',
    tabUrl: 'Check URL',
    tabScreenshot: 'Screenshot',
    tabEmail: 'Email headers',
    placeholderText:
      'Paste an SMS, WhatsApp forward, email, DM, or call transcript here…',
    placeholderUrl:
      'Enter a suspicious website link (e.g. https://sbi-kyc-update.xyz/verify)',
    placeholderEmail:
      'Paste raw email headers + body (From:, Reply-To:, Return-Path:, Authentication-Results: …)',
    uploadPrompt: 'Upload or drop a screenshot',
    uploadSub: 'SMS, WhatsApp, email, payment page, or QR code context (PNG, JPG, WebP — auto-resized safely)',
    scanButton: 'Analyze for scams',
    scanningLabel: 'Analyzing…',
    clearButton: 'Clear',
    tryExampleHeading: 'Try a realistic example',
    privacyShieldTitle: 'Privacy Shield',
    privacyShieldActive: 'Auto-masking phone, email, card, Aadhaar/SSN & OTP',
    privacyShieldOff: 'Paused — raw text will be sent',
    privacyZeroStorage: 'Zero server storage — scans stay only on your device.',
    redactedPreviewLabel: 'Redacted preview sent to AI',
    groundingLabel: 'Verify brand & domain via Web Search',
    familyModeLabel: 'Family Mode',
    familyModeActiveHint: 'Simple words and large text for elderly or non-technical readers',
    shareFamilyButton: 'Share WhatsApp warning with family',
    copiedToast: 'Copied WhatsApp warning to clipboard',
    verdictSafe: 'Safe',
    verdictSuspicious: 'Suspicious',
    verdictLikelyScam: 'Likely Scam',
    verdictDangerous: 'Dangerous',
    evidenceTitle: 'Evidence highlighter',
    evidenceHint: 'Hover, focus, or tap any highlighted phrase to inspect why it is risky.',
    redFlagsTitle: 'Detected red flags',
    tacticsTitle: 'Psychological manipulation tactics',
    actNowTitle: 'Act now checklist',
    avoidTitle: 'What NOT to do',
    verifySafelyTitle: 'How to verify safely',
    suggestedReplyTitle: 'Suggested safe reply',
    reportingTitle: 'Where to report',
    saferAltTitle: 'If this might be legitimate',
    downloadPng: 'Save PNG Card',
    printPdf: 'Print / PDF',
    emergencyShortcut: 'Already clicked, paid, or shared OTP?',
    recoveryTitle: 'Emergency Recovery Wizard',
    recoverySubtitle:
      'Tell us what happened and get a calm, time-prioritized containment and reporting plan tailored to your country.',
    quizTitle: 'Scam IQ Training Simulator',
    quizSubtitle:
      'Test your instincts against AI-generated scam and legitimate messages. Spot the tells before a real scammer texts you.',
    trendsTitle: 'Scan History & Personal Scam Trends',
    trendsSubtitle:
      'Stored exclusively in your browser localStorage. Inspect past verdicts and spot the scam tactics targeting you.',
    playbookTitle: 'The Scam Playbook',
    playbookSubtitle:
      'A searchable reference of the 12 most common digital scams — how they work, warning signs, examples, and prevention.',
    backendConnected: 'Backend connected',
    backendOffline: 'Backend unreachable',
    backendUnconfigured: 'Server not configured yet',
    serverNotConfiguredTitle: 'Server is not configured yet',
    serverNotConfiguredDesc:
      'The backend reported a missing GEMINI_API_KEY environment variable. Add GEMINI_API_KEY in your Vercel project settings (or .env.local for local development) to enable live AI analysis.',
  },
  hi: {
    brand: 'ScamShield AI',
    navScanner: 'स्कैनर',
    navRecovery: 'रिकवरी',
    navQuiz: 'स्कैम IQ',
    navTrends: 'इतिहास व ट्रेंड्स',
    navPlaybook: 'प्लेबुक',
    navEmergencyCta: 'आपातकालीन मदद',
    heroTitle: 'क्लिक या भुगतान करने से पहले किसी भी संदेश, लिंक या स्क्रीनशॉट की जाँच करें।',
    heroSubtitle:
      'तुरंत लोकल सुरक्षा जाँच और स्पष्ट AI विश्लेषण हर छिपे खतरे को उजागर कर आपको सही कदम बताते हैं।',
    tabText: 'टेक्स्ट पेस्ट करें',
    tabUrl: 'लिंक जाँचें',
    tabScreenshot: 'स्क्रीनशॉट',
    tabEmail: 'ईमेल हेडर',
    placeholderText: 'SMS, व्हाट्सऐप संदेश, ईमेल या कॉल का विवरण यहाँ पेस्ट करें…',
    placeholderUrl: 'संदिग्ध वेबसाइट लिंक दर्ज करें (जैसे https://sbi-kyc-update.xyz/verify)',
    placeholderEmail: 'ईमेल हेडर व संदेश यहाँ पेस्ट करें (From:, Reply-To:, SPF/DKIM …)',
    uploadPrompt: 'स्क्रीनशॉट अपलोड करें या यहाँ छोड़ें',
    uploadSub: 'SMS, व्हाट्सऐप, ईमेल, पेमेंट पेज या QR कोड (PNG, JPG, WebP)',
    scanButton: 'स्कैम की जाँच करें',
    scanningLabel: 'जाँच हो रही है…',
    clearButton: 'साफ़ करें',
    tryExampleHeading: 'असली जैसे उदाहरण आज़माएँ',
    privacyShieldTitle: 'प्राइवेसी शील्ड',
    privacyShieldActive: 'फ़ोन, ईमेल, कार्ड, आधार और OTP स्वतः छिपाए जा रहे हैं',
    privacyShieldOff: 'बंद — मूल टेक्स्ट भेजा जाएगा',
    privacyZeroStorage: 'सर्वर पर कुछ भी सेव नहीं होता — डेटा केवल आपके डिवाइस पर रहता है।',
    redactedPreviewLabel: 'AI को भेजा जाने वाला सुरक्षित प्रीव्यू',
    groundingLabel: 'वेब सर्च से ब्रांड और डोमेन सत्यापित करें',
    familyModeLabel: 'फ़ैमिली मोड',
    familyModeActiveHint: 'बुजुर्गों व परिवार के लिए बड़े अक्षर और सरल निर्देश',
    shareFamilyButton: 'परिवार को व्हाट्सऐप चेतावनी भेजें',
    copiedToast: 'व्हाट्सऐप चेतावनी कॉपी हो गई',
    verdictSafe: 'सुरक्षित',
    verdictSuspicious: 'संदिग्ध',
    verdictLikelyScam: 'संभावित स्कैम',
    verdictDangerous: 'खतरनाक',
    evidenceTitle: 'सबूत हाइलाइटर',
    evidenceHint: 'किसी भी हाइलाइट किए गए हिस्से पर टैप या होवर करके कारण देखें।',
    redFlagsTitle: 'मिले हुए खतरे के संकेत',
    tacticsTitle: 'मानसिक दबाव की तकनीकें',
    actNowTitle: 'अभी करने योग्य कदम',
    avoidTitle: 'क्या बिल्कुल न करें',
    verifySafelyTitle: 'सुरक्षित तरीके से पुष्टि कैसे करें',
    suggestedReplyTitle: 'सुरक्षित उत्तर सुझाव',
    reportingTitle: 'शिकायत कहाँ करें',
    saferAltTitle: 'यदि संदेश असली हो तो सुरक्षित विकल्प',
    downloadPng: 'PNG कार्ड सेव करें',
    printPdf: 'प्रिंट / PDF',
    emergencyShortcut: 'पहले ही क्लिक, भुगतान या OTP साझा कर दिया?',
    recoveryTitle: 'आपातकालीन रिकवरी विज़ार्ड',
    recoverySubtitle:
      'बताएँ कि क्या हुआ और अपने देश के अनुसार तुरंत उठाए जाने वाले कदम और हेल्पलाइन पाएँ।',
    quizTitle: 'स्कैम IQ प्रशिक्षण सिम्युलेटर',
    quizSubtitle:
      'असली और नकली संदेशों के बीच फर्क पहचानकर अपना स्कैम IQ बढ़ाएँ।',
    trendsTitle: 'स्कैन इतिहास और व्यक्तिगत ट्रेंड्स',
    trendsSubtitle:
      'केवल आपके ब्राउज़र में सुरक्षित। पिछले परिणाम और स्कैम के प्रकार देखें।',
    playbookTitle: 'स्कैम प्लेबुक',
    playbookSubtitle:
      '12 सबसे आम डिजिटल स्कैम — वे कैसे काम करते हैं, पहचान और बचाव के उपाय।',
    backendConnected: 'बैकएंड जुड़ा है',
    backendOffline: 'बैकएंड उपलब्ध नहीं',
    backendUnconfigured: 'सर्वर कॉन्फ़िगर नहीं है',
    serverNotConfiguredTitle: 'सर्वर अभी कॉन्फ़िगर नहीं है',
    serverNotConfiguredDesc:
      'बैकएंड में GEMINI_API_KEY सेट नहीं है। लाइव AI विश्लेषण चालू करने के लिए अपनी Vercel सेटिंग्स या .env.local में GEMINI_API_KEY जोड़ें।',
  },
  te: {
    brand: 'ScamShield AI',
    navScanner: 'స్కానర్',
    navRecovery: 'రికవరీ',
    navQuiz: 'స్కామ్ IQ',
    navTrends: 'చరిత్ర & ట్రెండ్స్',
    navPlaybook: 'ప్లేబుక్',
    navEmergencyCta: 'అత్యవసర సహాయం',
    heroTitle: 'క్లిక్ లేదా చెల్లింపు చేసే ముందు ఏ మెసేజ్, లింక్ లేదా స్క్రీన్‌షాట్‌నైనా తనిఖీ చేయండి.',
    heroSubtitle:
      'తక్షణ లోకల్ సెక్యూరిటీ తనిఖీలు మరియు స్పష్టమైన AI విశ్లేషణ ప్రతి దాగి ఉన్న ప్రమాదాన్ని చూపిస్తాయి.',
    tabText: 'టెక్స్ట్ పేస్ట్ చేయండి',
    tabUrl: 'లింక్ తనిఖీ',
    tabScreenshot: 'స్క్రీన్‌షాట్',
    tabEmail: 'ఇమెయిల్ హెడర్స్',
    placeholderText: 'SMS, వాట్సాప్ మెసేజ్, ఇమెయిల్ లేదా కాల్ వివరాలను ఇక్కడ పేస్ట్ చేయండి…',
    placeholderUrl: 'అనుమానాస్పద లింక్ నమోదు చేయండి (ఉదా: https://sbi-kyc-update.xyz/verify)',
    placeholderEmail: 'పూర్తి ఇమెయిల్ హెడర్స్ + బాడీ పేస్ట్ చేయండి (From:, Reply-To:, SPF/DKIM …)',
    uploadPrompt: 'స్క్రీన్‌షాట్ అప్‌లోడ్ చేయండి లేదా ఇక్కడ వేయండి',
    uploadSub: 'SMS, వాట్సాప్, ఇమెయిల్, పేమెంట్ పేజీ లేదా QR కోడ్ (PNG, JPG, WebP)',
    scanButton: 'స్కామ్ కోసం విశ్లేషించండి',
    scanningLabel: 'విశ్లేషిస్తోంది…',
    clearButton: 'క్లియర్',
    tryExampleHeading: 'వాస్తవిక ఉదాహరణను ప్రయత్నించండి',
    privacyShieldTitle: 'ప్రైవసీ షీల్డ్',
    privacyShieldActive: 'ఫోన్, ఇమెయిల్, కార్డ్, ఆధార్ మరియు OTP స్వయంచాలకంగా దాచబడతాయి',
    privacyShieldOff: 'ఆఫ్ — అసలు టెక్స్ట్ పంపబడుతుంది',
    privacyZeroStorage: 'సర్వర్‌లో ఏదీ సేవ్ అవదు — స్కాన్‌లు మీ డివైస్‌లోనే ఉంటాయి.',
    redactedPreviewLabel: 'AI కి పంపే రక్షిత ప్రివ్యూ',
    groundingLabel: 'వెబ్ సెర్చ్ ద్వారా బ్రాండ్ & డొమైన్ ధృవీకరించండి',
    familyModeLabel: 'ఫ్యామిలీ మోడ్',
    familyModeActiveHint: 'పెద్దల కోసం పెద్ద అక్షరాలు మరియు సులభమైన సూచనలు',
    shareFamilyButton: 'కుటుంబానికి వాట్సాప్ హెచ్చరిక పంపండి',
    copiedToast: 'వాట్సాప్ హెచ్చరిక కాపీ చేయబడింది',
    verdictSafe: 'సురక్షితం',
    verdictSuspicious: 'అనుమానాస్పదం',
    verdictLikelyScam: 'స్కామ్ అయ్యే అవకాశం',
    verdictDangerous: 'ప్రమాదకరం',
    evidenceTitle: 'ఆధారాల హైలైటర్',
    evidenceHint: 'కారణం చూడటానికి హైలైట్ చేసిన వాక్యంపై ట్యాప్ లేదా హోవర్ చేయండి.',
    redFlagsTitle: 'గుర్తించిన ప్రమాద సంకేతాలు',
    tacticsTitle: 'మానసిక ఒత్తిడి వ్యూహాలు',
    actNowTitle: 'ఇప్పుడు చేయాల్సిన పనులు',
    avoidTitle: 'ఏమి చేయకూడదు',
    verifySafelyTitle: 'సురక్షితంగా ఎలా ధృవీకరించాలి',
    suggestedReplyTitle: 'సురక్షిత ప్రత్యుత్తరం',
    reportingTitle: 'ఎక్కడ ఫిర్యాదు చేయాలి',
    saferAltTitle: 'ఇది నిజమైనదైతే సురక్షిత మార్గం',
    downloadPng: 'PNG కార్డ్ సేవ్ చేయండి',
    printPdf: 'ప్రింట్ / PDF',
    emergencyShortcut: 'ఇప్పటికే క్లిక్ చేశారా, డబ్బు పంపారా లేదా OTP చెప్పారా?',
    recoveryTitle: 'అత్యవసర రికవరీ విజార్డ్',
    recoverySubtitle:
      'ఏమి జరిగిందో ఎంచుకుని, మీ దేశానికి తగిన తక్షణ రక్షణ మరియు ఫిర్యాదు ప్రణాళికను పొందండి.',
    quizTitle: 'స్కామ్ IQ శిక్షణ సిమ్యులేటర్',
    quizSubtitle:
      'అసలు మరియు నకిలీ మెసేజ్‌లను గుర్తించి మీ స్కామ్ IQ ను పెంచుకోండి.',
    trendsTitle: 'స్కాన్ చరిత్ర & వ్యక్తిగత ట్రెండ్స్',
    trendsSubtitle:
      'మీ బ్రౌజర్‌లో మాత్రమే నిల్వ చేయబడుతుంది. గత ఫలితాలను మరియు ట్రెండ్‌లను చూడండి.',
    playbookTitle: 'స్కామ్ ప్లేబుక్',
    playbookSubtitle:
      '12 అత్యంత సాధారణ డిజిటల్ స్కామ్‌లు — అవి ఎలా పనిచేస్తాయి, గుర్తింపు మరియు రక్షణ చిట్కాలు.',
    backendConnected: 'బ్యాకెండ్ కనెక్ట్ అయింది',
    backendOffline: 'బ్యాకెండ్ అందుబాటులో లేదు',
    backendUnconfigured: 'సర్వర్ కాన్ఫిగర్ కాలేదు',
    serverNotConfiguredTitle: 'సర్వర్ ఇంకా కాన్ఫిగర్ చేయబడలేదు',
    serverNotConfiguredDesc:
      'బ్యాకెండ్‌లో GEMINI_API_KEY సెట్ చేయబడలేదు. లైవ్ AI విశ్లేషణ కోసం మీ Vercel సెట్టింగ్స్ లేదా .env.local లో GEMINI_API_KEY జోడించండి.',
  },
};
