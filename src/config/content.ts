import type { LanguageCode, ScanInputType, ScamType } from '../types/index.ts';

/** Localized UI copy dictionary — single source of truth so no message or disclaimer is duplicated. */
export interface UiStrings {
  brand: string;
  skipToContent: string;
  navScanner: string;
  navRecovery: string;
  navQuiz: string;
  navTrends: string;
  navPlaybook: string;
  navAccessibility: string;
  heroTitle: string;
  heroSubtitle: string;
  tabText: string;
  tabUrl: string;
  tabScreenshot: string;
  tabEmail: string;
  labelText: string;
  labelUrl: string;
  labelEmail: string;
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
  accessibilityTitle: string;
  accessibilitySubtitle: string;
  backendConnected: string;
  backendOffline: string;
  backendUnconfigured: string;
  serverNotConfiguredTitle: string;
  serverNotConfiguredDesc: string;
  footerPrivacyNote: string;
  advisoryDisclaimer: string;
  loadingStages: readonly [string, string, string];
}

export const TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  en: {
    brand: 'ScamShield AI',
    skipToContent: 'Skip to main content',
    navScanner: 'Scanner',
    navRecovery: 'Recovery',
    navQuiz: 'Scam IQ',
    navTrends: 'History',
    navPlaybook: 'Playbook',
    navAccessibility: 'Accessibility',
    heroTitle: 'Inspect a suspicious message before it costs you.',
    heroSubtitle:
      'Paste a text, link, email header, or screenshot. Local link rules run first; structured AI analysis explains every red flag in plain language.',
    tabText: 'Message text',
    tabUrl: 'Web link',
    tabScreenshot: 'Screenshot',
    tabEmail: 'Email headers',
    labelText: 'Message, SMS, WhatsApp forward, or call transcript',
    labelUrl: 'Suspicious URL or website address',
    labelEmail: 'Raw email headers and message body',
    placeholderText: 'e.g. "URGENT: Your account will be blocked in 24 hours..."',
    placeholderUrl: 'e.g. https://sbi-kyc-update.xyz/verify',
    placeholderEmail: 'From:, Reply-To:, Return-Path:, Authentication-Results:, followed by the message…',
    uploadPrompt: 'Select or drop a screenshot',
    uploadSub: 'SMS, WhatsApp, payment prompt, or QR screen (PNG, JPG, WebP — resized locally under 4 MB)',
    scanButton: 'Examine now',
    scanningLabel: 'Examining…',
    clearButton: 'Clear',
    tryExampleHeading: 'Sample case files (one click)',
    privacyShieldTitle: 'Privacy Shield',
    privacyShieldActive: 'Masks phone numbers, emails, cards, Aadhaar/SSN, and OTPs locally before sending.',
    privacyShieldOff: 'Paused — unmodified text will be sent for analysis.',
    redactedPreviewLabel: 'Inspect redacted text',
    groundingLabel: 'Cross-check domain via Web Search',
    familyModeLabel: 'Family Mode',
    familyModeActiveHint: 'Larger print and one plain instruction for elderly or non-technical readers',
    shareFamilyButton: 'Copy WhatsApp warning',
    copiedToast: 'WhatsApp warning copied',
    verdictSafe: 'Safe',
    verdictSuspicious: 'Suspicious',
    verdictLikelyScam: 'Likely Scam',
    verdictDangerous: 'Dangerous',
    evidenceTitle: 'Annotated evidence',
    evidenceHint: 'Select or focus any marked phrase to read the investigator note.',
    redFlagsTitle: 'Specific red flags',
    tacticsTitle: 'Pressure tactics used',
    actNowTitle: 'Your next steps',
    avoidTitle: 'Do not do this',
    verifySafelyTitle: 'Verify independently',
    suggestedReplyTitle: 'Suggested reply',
    reportingTitle: 'Official reporting',
    saferAltTitle: 'If this could still be genuine',
    downloadPng: 'Save PNG card',
    printPdf: 'Print / PDF',
    emergencyShortcut: 'Already clicked, paid, or shared an OTP?',
    recoveryTitle: 'Emergency Recovery Wizard',
    recoverySubtitle:
      'Pick what happened to build a calm, time-ordered containment checklist with official reporting contacts.',
    quizTitle: 'Scam IQ Simulator',
    quizSubtitle:
      'Practice spotting synthetic scam and genuine messages before a real fraudster reaches your inbox.',
    trendsTitle: 'Local History & Trends',
    trendsSubtitle:
      'Saved only in this browser. Review past verdicts or clear everything anytime.',
    playbookTitle: 'Field Playbook',
    playbookSubtitle:
      'Twelve recurring digital scam patterns — mechanics, tells, real-style scripts, and defenses.',
    accessibilityTitle: 'Accessibility Statement',
    accessibilitySubtitle:
      'Our conformance target, inclusive design decisions, known limitations, and how to report an issue.',
    backendConnected: 'API connected',
    backendOffline: 'API unreachable',
    backendUnconfigured: 'Server not configured',
    serverNotConfiguredTitle: 'Server is not configured yet',
    serverNotConfiguredDesc:
      'The backend reported a missing GEMINI_API_KEY variable. Configure GEMINI_API_KEY in your Vercel environment settings (or .env.local locally) to run AI analysis.',
    footerPrivacyNote: 'Zero server storage — history stays on your device.',
    advisoryDisclaimer:
      'Advisory check only: always confirm financial requests directly inside official apps or via the phone number on your card.',
    loadingStages: [
      'Checking links, domains, and header alignment…',
      'Evaluating social-engineering language and local signals…',
      'Cross-checking brand claims and assembling guidance…',
    ],
  },
  hi: {
    brand: 'ScamShield AI',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
    navScanner: 'स्कैनर',
    navRecovery: 'रिकवरी',
    navQuiz: 'स्कैम IQ',
    navTrends: 'इतिहास',
    navPlaybook: 'प्लेबुक',
    navAccessibility: 'सुगम्यता',
    heroTitle: 'क्लिक या भुगतान से पहले किसी भी संदिग्ध संदेश की जाँच करें।',
    heroSubtitle:
      'टेक्स्ट, लिंक, ईमेल हेडर या स्क्रीनशॉट डालें। लोकल नियम और स्पष्ट AI विश्लेषण हर छिपे खतरे को सरल भाषा में समझाते हैं।',
    tabText: 'संदेश टेक्स्ट',
    tabUrl: 'वेब लिंक',
    tabScreenshot: 'स्क्रीनशॉट',
    tabEmail: 'ईमेल हेडर',
    labelText: 'SMS, व्हाट्सऐप संदेश, ईमेल या कॉल का विवरण',
    labelUrl: 'संदिग्ध लिंक या वेबसाइट पता',
    labelEmail: 'ईमेल हेडर और पूरा संदेश',
    placeholderText: 'जैसे: "तुरंत KYC अपडेट करें वरना खाता 24 घंटे में बंद हो जाएगा..."',
    placeholderUrl: 'जैसे: https://sbi-kyc-update.xyz/verify',
    placeholderEmail: 'From:, Reply-To:, Return-Path:, Authentication-Results: और संदेश…',
    uploadPrompt: 'स्क्रीनशॉट चुनें या यहाँ छोड़ें',
    uploadSub: 'SMS, व्हाट्सऐप, पेमेंट पेज या QR स्क्रीन (PNG, JPG, WebP — 4 MB से कम)',
    scanButton: 'जाँच करें',
    scanningLabel: 'जाँच जारी है…',
    clearButton: 'साफ़ करें',
    tryExampleHeading: 'एक-क्लिक उदाहरण केस',
    privacyShieldTitle: 'प्राइवेसी शील्ड',
    privacyShieldActive: 'भेजने से पहले फ़ोन, ईमेल, कार्ड, आधार/SSN और OTP स्वतः छिपाए जाते हैं।',
    privacyShieldOff: 'बंद — मूल टेक्स्ट भेजा जाएगा।',
    redactedPreviewLabel: 'सुरक्षित प्रीव्यू देखें',
    groundingLabel: 'वेब सर्च से डोमेन सत्यापित करें',
    familyModeLabel: 'फ़ैमिली मोड',
    familyModeActiveHint: 'बुजुर्गों के लिए बड़े अक्षर और एक स्पष्ट निर्देश',
    shareFamilyButton: 'व्हाट्सऐप चेतावनी कॉपी करें',
    copiedToast: 'व्हाट्सऐप चेतावनी कॉपी हो गई',
    verdictSafe: 'सुरक्षित',
    verdictSuspicious: 'संदिग्ध',
    verdictLikelyScam: 'संभावित स्कैम',
    verdictDangerous: 'खतरनाक',
    evidenceTitle: 'चिह्नित सबूत',
    evidenceHint: 'कारण पढ़ने के लिए किसी भी हाइलाइट किए भाग को चुनें।',
    redFlagsTitle: 'मिले हुए खतरे के संकेत',
    tacticsTitle: 'मानसिक दबाव की तकनीकें',
    actNowTitle: 'अभी करने योग्य कदम',
    avoidTitle: 'क्या न करें',
    verifySafelyTitle: 'सुरक्षित पुष्टि कैसे करें',
    suggestedReplyTitle: 'सुझाया गया उत्तर',
    reportingTitle: 'आधिकारिक शिकायत',
    saferAltTitle: 'यदि संदेश असली हो सकता है',
    downloadPng: 'PNG कार्ड सेव करें',
    printPdf: 'प्रिंट / PDF',
    emergencyShortcut: 'पहले ही क्लिक, भुगतान या OTP दे दिया?',
    recoveryTitle: 'आपातकालीन रिकवरी विज़ार्ड',
    recoverySubtitle:
      'जो हुआ वह चुनें और अपने देश की हेल्पलाइन के साथ प्राथमिकता वाले कदम पाएँ।',
    quizTitle: 'स्कैम IQ सिम्युलेटर',
    quizSubtitle: 'असली और नकली संदेशों की पहचान का अभ्यास करें।',
    trendsTitle: 'लोकल इतिहास और ट्रेंड्स',
    trendsSubtitle: 'केवल इस ब्राउज़र में सहेजा गया। पिछले परिणाम देखें या हटाएँ।',
    playbookTitle: 'स्कैम प्लेबुक',
    playbookSubtitle: '12 सबसे आम डिजिटल स्कैम — तरीका, संकेत, उदाहरण और बचाव।',
    accessibilityTitle: 'सुगम्यता विवरण',
    accessibilitySubtitle: 'WCAG 2.2 AA मानक, समावेशी डिज़ाइन और समस्या रिपोर्ट करने का तरीका।',
    backendConnected: 'API जुड़ा है',
    backendOffline: 'API उपलब्ध नहीं',
    backendUnconfigured: 'सर्वर कॉन्फ़िगर नहीं है',
    serverNotConfiguredTitle: 'सर्वर अभी कॉन्फ़िगर नहीं है',
    serverNotConfiguredDesc:
      'बैकएंड में GEMINI_API_KEY सेट नहीं है। Vercel सेटिंग्स या .env.local में GEMINI_API_KEY जोड़ें।',
    footerPrivacyNote: 'सर्वर पर कोई डेटा सेव नहीं होता — इतिहास केवल आपके डिवाइस पर रहता है।',
    advisoryDisclaimer:
      'केवल सलाहकार जाँच: वित्तीय अनुरोधों की पुष्टि हमेशा आधिकारिक ऐप या कार्ड पर लिखे नंबर से करें।',
    loadingStages: [
      'लिंक, डोमेन और ईमेल हेडर की जाँच हो रही है…',
      'संदेश की भाषा और स्थानीय संकेतों का विश्लेषण हो रहा है…',
      'ब्रांड दावों की पुष्टि कर मार्गदर्शन तैयार हो रहा है…',
    ],
  },
  te: {
    brand: 'ScamShield AI',
    skipToContent: 'ప్రధాన కంటెంట్‌కు వెళ్ళండి',
    navScanner: 'స్కానర్',
    navRecovery: 'రికవరీ',
    navQuiz: 'స్కామ్ IQ',
    navTrends: 'చరిత్ర',
    navPlaybook: 'ప్లేబుక్',
    navAccessibility: 'యాక్సెసిబిలిటీ',
    heroTitle: 'క్లిక్ లేదా చెల్లింపు ముందు ఏ అనుమానాస్పద మెసేజ్‌నైనా తనిఖీ చేయండి.',
    heroSubtitle:
      'టెక్స్ట్, లింక్, ఇమెయిల్ హెడర్ లేదా స్క్రీన్‌షాట్ ఇవ్వండి. లోకల్ నియమాలు మరియు స్పష్టమైన AI ప్రతి ప్రమాదాన్ని సులభంగా వివరిస్తాయి.',
    tabText: 'మెసేజ్ టెక్స్ట్',
    tabUrl: 'వెబ్ లింక్',
    tabScreenshot: 'స్క్రీన్‌షాట్',
    tabEmail: 'ఇమెయిల్ హెడర్స్',
    labelText: 'SMS, వాట్సాప్ మెసేజ్, ఇమెయిల్ లేదా కాల్ వివరాలు',
    labelUrl: 'అనుమానాస్పద URL లేదా వెబ్‌సైట్ చిరునామా',
    labelEmail: 'ఇమెయిల్ హెడర్స్ మరియు పూర్తి సందేశం',
    placeholderText: 'ఉదా: "24 గంటల్లో KYC అప్‌డేట్ చేయకపోతే ఖాతా బ్లాక్ అవుతుంది..."',
    placeholderUrl: 'ఉదా: https://sbi-kyc-update.xyz/verify',
    placeholderEmail: 'From:, Reply-To:, Return-Path:, Authentication-Results: మరియు మెసేజ్…',
    uploadPrompt: 'స్క్రీన్‌షాట్ ఎంచుకోండి లేదా ఇక్కడ వేయండి',
    uploadSub: 'SMS, వాట్సాప్, పేమెంట్ స్క్రీన్ లేదా QR కోడ్ (PNG, JPG, WebP — 4 MB లోపు)',
    scanButton: 'తనిఖీ చేయండి',
    scanningLabel: 'పరిశీలిస్తోంది…',
    clearButton: 'క్లియర్',
    tryExampleHeading: 'ఒక-క్లిక్ ఉదాహరణలు',
    privacyShieldTitle: 'ప్రైవసీ షీల్డ్',
    privacyShieldActive: 'పంపే ముందు ఫోన్, ఇమెయిల్, కార్డ్, ఆధార్/SSN మరియు OTP స్వయంగా దాచబడతాయి.',
    privacyShieldOff: 'ఆఫ్ — అసలు టెక్స్ట్ పంపబడుతుంది.',
    redactedPreviewLabel: 'రక్షిత ప్రివ్యూ చూడండి',
    groundingLabel: 'వెబ్ సెర్చ్ ద్వారా డొమైన్ ధృవీకరించండి',
    familyModeLabel: 'ఫ్యామిలీ మోడ్',
    familyModeActiveHint: 'పెద్దల కోసం పెద్ద అక్షరాలు మరియు ఒక స్పష్టమైన సూచన',
    shareFamilyButton: 'వాట్సాప్ హెచ్చరిక కాపీ చేయండి',
    copiedToast: 'వాట్సాప్ హెచ్చరిక కాపీ అయింది',
    verdictSafe: 'సురక్షితం',
    verdictSuspicious: 'అనుమానాస్పదం',
    verdictLikelyScam: 'స్కామ్ అవకాశం',
    verdictDangerous: 'ప్రమాదకరం',
    evidenceTitle: 'గుర్తించిన ఆధారాలు',
    evidenceHint: 'వివరణ చదవడానికి హైలైట్ చేసిన భాగాన్ని ఎంచుకోండి.',
    redFlagsTitle: 'ప్రమాద సంకేతాలు',
    tacticsTitle: 'మానసిక ఒత్తిడి వ్యూహాలు',
    actNowTitle: 'తదుపరి చర్యలు',
    avoidTitle: 'చేయకూడనివి',
    verifySafelyTitle: 'సురక్షితంగా ధృవీకరించండి',
    suggestedReplyTitle: 'సూచించిన ప్రత్యుత్తరం',
    reportingTitle: 'అధికారిక ఫిర్యాదు',
    saferAltTitle: 'ఇది నిజమైనదైతే సురక్షిత మార్గం',
    downloadPng: 'PNG కార్డ్ సేవ్ చేయండి',
    printPdf: 'ప్రింట్ / PDF',
    emergencyShortcut: 'ఇప్పటికే క్లిక్ చేశారా, డబ్బు పంపారా లేదా OTP చెప్పారా?',
    recoveryTitle: 'అత్యవసర రికవరీ విజార్డ్',
    recoverySubtitle:
      'ఏమి జరిగిందో ఎంచుకుని, మీ దేశం హెల్ప్‌లైన్‌తో ప్రాధాన్యత గల చర్యల జాబితా పొందండి.',
    quizTitle: 'స్కామ్ IQ సిమ్యులేటర్',
    quizSubtitle: 'అసలు మరియు నకిలీ మెసేజ్‌లను గుర్తించడం అభ్యసించండి.',
    trendsTitle: 'లోకల్ చరిత్ర & ట్రెండ్స్',
    trendsSubtitle: 'ఈ బ్రౌజర్‌లో మాత్రమే నిల్వ చేయబడుతుంది. గత ఫలితాలను చూడండి లేదా తొలగించండి.',
    playbookTitle: 'స్కామ్ ప్లేబుక్',
    playbookSubtitle: '12 సాధారణ డిజిటల్ స్కామ్‌లు — విధానం, సంకేతాలు, ఉదాహరణలు మరియు రక్షణ.',
    accessibilityTitle: 'యాక్సెసిబిలిటీ ప్రకటన',
    accessibilitySubtitle: 'WCAG 2.2 AA ప్రమాణాలు, సమ్మిళిత డిజైన్ మరియు సమస్య నివేదిక మార్గం.',
    backendConnected: 'API కనెక్ట్ అయింది',
    backendOffline: 'API అందుబాటులో లేదు',
    backendUnconfigured: 'సర్వర్ కాన్ఫిగర్ కాలేదు',
    serverNotConfiguredTitle: 'సర్వర్ ఇంకా కాన్ఫిగర్ కాలేదు',
    serverNotConfiguredDesc:
      'బ్యాకెండ్‌లో GEMINI_API_KEY లేదు. Vercel సెట్టింగ్స్ లేదా .env.local లో GEMINI_API_KEY జోడించండి.',
    footerPrivacyNote: 'సర్వర్‌లో ఏదీ సేవ్ అవదు — చరిత్ర మీ డివైస్‌లోనే ఉంటుంది.',
    advisoryDisclaimer:
      'సలహా తనిఖీ మాత్రమే: ఆర్థిక అభ్యర్థనలను ఎల్లప్పుడూ అధికారిక యాప్ లేదా మీ కార్డ్ నంబర్ ద్వారా ధృవీకరించండి.',
    loadingStages: [
      'లింకులు, డొమైన్లు మరియు ఇమెయిల్ హెడర్స్ తనిఖీ చేస్తోంది…',
      'సందేశ భాష మరియు స్థానిక సంకేతాలను విశ్లేషిస్తోంది…',
      'బ్రాండ్ వివరాలను ధృవీకరించి మార్గదర్శనం రూపొందిస్తోంది…',
    ],
  },
};

/** One-click sample scam definition. */
export interface SampleScam {
  id: string;
  label: string;
  inputType: ScanInputType;
  content: string;
}

export const SAMPLE_SCAMS: readonly SampleScam[] = [
  {
    id: 'bank-kyc-sms',
    label: 'Bank KYC SMS',
    inputType: 'text',
    content:
      'URGENT: Dear SBI Customer, your YONO SBI account will be BLOCKED within 24 hours because your PAN KYC has expired! Update immediately at http://sbi-yono-kyc-verify.xyz/pan-update or call +91 98765 43210 to avoid permanent account freeze.',
  },
  {
    id: 'fake-job-offer',
    label: 'Fake Job Offer',
    inputType: 'text',
    content:
      'Hello! We are hiring part-time remote assistants from Amazon & YouTube Marketing. Earn Rs. 3,000 to Rs. 8,000 daily working 30 mins from home by liking videos — no experience needed! Message our Telegram receptionist @hr_bonus_desk and pay a small refundable Rs. 1,000 registration fee for VIP tasks.',
  },
  {
    id: 'parcel-delivery',
    label: 'Parcel Delivery',
    inputType: 'text',
    content:
      'India Post Alert: Your parcel IN8842190 is on hold at customs due to an incomplete address. Your package will be returned within 12 hours unless you pay a Rs. 45 redelivery customs fee at https://indiapost.track-parcel-hold.top/pay.',
  },
  {
    id: 'lottery-prize',
    label: 'Lottery Prize',
    inputType: 'text',
    content:
      'CONGRATULATIONS!!! Your mobile number was selected as the KBC WhatsApp Lucky Draw Winner of ₹25,00,000! To claim your prize today only, send your Aadhaar copy and pay ₹4,500 processing fee via UPI or Google Play gift card to Manager Rana Pratap.',
  },
  {
    id: 'upi-collect',
    label: 'UPI Collect Scam',
    inputType: 'text',
    content:
      'Hi I am Army officer buying your sofa on OLX. I am sending ₹15,000 now via PhonePe army portal. Please scan this QR code and enter your UPI PIN to receive ₹15,000 directly into your bank account immediately.',
  },
  {
    id: 'crypto-investment',
    label: 'Crypto Investment',
    inputType: 'text',
    content:
      'Exclusive VIP Trading Signal Group! Our AI arbitrage bot delivers GUARANTEED 3x returns in 7 days with zero risk. Deposit minimum 500 USDT today at https://binance-vip-yield.vip/deposit before seats close tonight!!!',
  },
];

export const SAMPLE_PHISHING_EMAIL = `From: "HDFC Bank Security Desk" <hdfc.kyc.alerts99@gmail.com>
Reply-To: verify-support@hdfc-secure-login.xyz
Return-Path: <bounce@mailer-promo.top>
Subject: FINAL NOTICE: NetBanking Suspended - Verify OTP & PAN Immediately
Authentication-Results: mx.google.com; spf=fail (sender IP not authorized); dkim=fail; dmarc=fail

Dear Customer,
Your HDFC NetBanking profile has been temporarily restricted due to unverified KYC details.
Click here within 6 hours to avoid permanent closure: https://secure.hdfcbank.verify-kyc-now.xyz/login
Please keep your registered mobile OTP ready to confirm identity.`;

/** Field Playbook entry documenting one of the 12 most common scam archetypes. */
export interface PlaybookEntry {
  id: string;
  scamType: ScamType;
  title: string;
  shortTagline: string;
  severity: 'High' | 'Critical';
  howItWorks: string;
  warningSigns: readonly string[];
  realStyleExample: string;
  preventionTips: readonly string[];
}

export const SCAM_PLAYBOOK: readonly PlaybookEntry[] = [
  {
    id: 'kyc-bank',
    scamType: 'KYC/bank impersonation',
    title: 'KYC & Bank Account Suspension',
    shortTagline: 'Urgent alerts threatening an account or SIM freeze unless you follow a KYC link.',
    severity: 'Critical',
    howItWorks:
      'Fraudsters spoof bank SMS or WhatsApp notices claiming PAN/KYC expired. The link opens a cloned banking login that steals credentials and OTPs or triggers a malicious APK download.',
    warningSigns: [
      'Short countdowns ("blocked within 24 hours") paired with a clickable link',
      'Unofficial lookalike domains such as sbi-kyc-update.xyz or bit.ly shorteners',
      'Requests for OTP or screen-sharing tools (AnyDesk, TeamViewer)',
    ],
    realStyleExample:
      'Dear Customer, your HDFC account will be blocked today as PAN KYC is pending. Update now: http://hdfc-pan-kyc.xyz/verify',
    preventionTips: [
      'Banks never update KYC over SMS links or third-party APKs.',
      'Open your official banking app directly from your home screen.',
    ],
  },
  {
    id: 'upi-collect',
    scamType: 'UPI/payment request',
    title: 'UPI Collect & "Scan QR to Receive"',
    shortTagline: 'Fake buyers claim you must enter your UPI PIN or scan a QR code to accept incoming funds.',
    severity: 'Critical',
    howItWorks:
      'Common on classifieds and fake refund calls. The caller sends a Collect Request or QR code and coaches you into tapping Pay and entering your PIN—actually debiting your account.',
    warningSigns: [
      'Any claim that a UPI PIN or QR scan is needed to RECEIVE money',
      'Buyer posing as an army officer or corporate buyer in a rush',
      'Small ₹1 test credit followed by a large collect request',
    ],
    realStyleExample:
      'I have sent ₹12,000 for your listing. Open GPay, approve the request, and enter your UPI PIN to receive money.',
    preventionTips: [
      'UPI PIN is strictly for paying out, never for receiving.',
      'Read the top line in your UPI app: if it says "Paying to", decline.',
    ],
  },
  {
    id: 'fake-job',
    scamType: 'fake job offer',
    title: 'Part-Time Task & Fake Job Offers',
    shortTagline: 'Unsolicited WhatsApp/Telegram offers paying thousands daily for liking videos or rating hotels.',
    severity: 'High',
    howItWorks:
      'Scammers pay small initial rewards (₹150–₹500) to build credibility, then move victims into Telegram "prepaid VIP tasks" requiring escalating deposits that can never be withdrawn.',
    warningSigns: [
      'Unsolicited recruiter text from an unknown international number',
      'Unrealistic daily pay with zero interview or skills check',
      'Requires paying a registration fee or prepaid task deposit',
    ],
    realStyleExample:
      'Work from home part-time! Like 5 YouTube videos and earn ₹3,000–₹8,000 daily. Join our Telegram desk now.',
    preventionTips: [
      'Legitimate employers never ask candidates to deposit money to earn wages.',
      'Verify openings only on the company’s official careers website.',
    ],
  },
  {
    id: 'digital-arrest',
    scamType: 'impersonation of authority',
    title: 'Authority Impersonation & "Digital Arrest"',
    shortTagline: 'Fake police, CBI, Customs, or TRAI callers threatening arrest over video call unless you transfer funds.',
    severity: 'Critical',
    howItWorks:
      'Callers claim a parcel with illegal items or a SIM linked to money laundering is registered to your ID. Impostors in uniform keep victims isolated on video calls and coerce transfers to "verification accounts".',
    warningSigns: [
      'Threats of an "arrest warrant", "digital arrest", or "narcotics parcel" by phone',
      'Orders to stay on camera, stay silent, and tell no relatives',
      'Instructions to move savings into an "RBI / Supreme Court verification account"',
    ],
    realStyleExample:
      'TRAI Notice: Your mobile number will be disconnected in 2 hours due to illegal activity. Press 9 to speak with Mumbai Cyber Crime.',
    preventionTips: [
      'Police, CBI, ED, and courts never conduct video-call arrests or demand verification transfers.',
      'Hang up, tell someone nearby, and verify via 1930 or your local station.',
    ],
  },
  {
    id: 'phishing',
    scamType: 'phishing',
    title: 'Credential Phishing Emails',
    shortTagline: 'Spoofed emails imitating Microsoft, Apple, PayPal, Netflix, or banks to capture logins.',
    severity: 'High',
    howItWorks:
      'Emails warn of failed billing or locked cloud storage. Buttons route to lookalike login pages that capture passwords and one-time codes in real time.',
    warningSigns: [
      'Display name claims a major brand while the actual email uses free webmail or an unrelated domain',
      'Reply-To differs from From, or SPF/DKIM/DMARC fails',
      'Link destination does not match the brand’s official root domain',
    ],
    realStyleExample:
      'From: "Apple Billing" <billing.notice@icloud-renew-fast.xyz> — Your iCloud storage payment failed. Update card now.',
    preventionTips: [
      'Inspect the actual domain behind every link and sender address.',
      'Use a password manager—it will not autofill credentials on spoofed domains.',
    ],
  },
  {
    id: 'smishing',
    scamType: 'smishing',
    title: 'SMS Phishing (Utility & Challan Alerts)',
    shortTagline: 'Urgent texts about power disconnection tonight, traffic challans, or expiring reward points.',
    severity: 'High',
    howItWorks:
      'Exploits routine household anxieties with a tight evening cutoff, pushing recipients to tap a shortened link or dial a personal mobile number posing as a utility officer.',
    warningSigns: [
      'Sent from a standard 10-digit mobile number rather than an official sender header',
      'Threatens electricity cutoff tonight at 9:30 PM',
      'Contains shortened URLs or .apk file links',
    ],
    realStyleExample:
      'Dear consumer your electricity power will be disconnected tonight at 9:30 PM because last month bill was not updated. Call 98XXXXXXXX.',
    preventionTips: [
      'Verify bills and challans only inside official utility or Parivahan portals.',
      'Never call a personal mobile number quoted inside a warning text.',
    ],
  },
  {
    id: 'delivery-parcel',
    scamType: 'delivery/parcel',
    title: 'Fake Parcel & Customs Fee Texts',
    shortTagline: 'Messages claiming a courier is held and needs a tiny redelivery or customs charge.',
    severity: 'High',
    howItWorks:
      'Mass-mailed courier notices ask for ₹25–₹100 ($2) to "confirm address". The checkout form harvests card numbers and triggers a much larger unauthorized OTP debit.',
    warningSigns: [
      'Generic courier alert with no merchant name or unfamiliar tracking number',
      'Domain is not indiapost.gov.in, fedex.com, dhl.com, or usps.com',
      'Requests card details and OTP for a trivial redelivery fee',
    ],
    realStyleExample:
      'India Post: Delivery attempted today. Incomplete address. Confirm within 12h at https://parcel-redelivery-fee.click',
    preventionTips: [
      'Track deliveries exclusively inside the shopping app where you placed the order.',
      'Check the exact debit amount inside every bank OTP SMS before typing it.',
    ],
  },
  {
    id: 'investment-crypto',
    scamType: 'investment/crypto',
    title: 'Crypto, Stock Tip & "Pig Butchering" Groups',
    shortTagline: 'Fake WhatsApp trading circles and cloned apps displaying fabricated high profits.',
    severity: 'Critical',
    howItWorks:
      'Victims are added to "institutional IPO" or crypto groups populated by shill accounts bragging about huge returns. Cloned apps show fake balances, then demand endless "tax" fees to withdraw.',
    warningSigns: [
      'Guaranteed daily profits, doubled crypto, or "institutional IPO quota" claims',
      'Instructions to install an unlisted app or transfer to rotating personal/USDT accounts',
      'Upfront "withdrawal tax" demanded to unlock supposed earnings',
    ],
    realStyleExample:
      'VIP Institutional Trading Group: Join AI stock picks for guaranteed 20% weekly returns. Deposit USDT today.',
    preventionTips: [
      'Check every broker directly on official SEBI, SEC, or FCA registries.',
      'Never invest via WhatsApp/Telegram groups or apps downloaded outside official stores.',
    ],
  },
  {
    id: 'lottery-prize',
    scamType: 'lottery/prize',
    title: 'Lottery, Lucky Draw & Cashback Prizes',
    shortTagline: 'Announcements that your phone number won a large prize—requiring a processing fee.',
    severity: 'High',
    howItWorks:
      'Scammers forward edited certificates with celebrity logos, then collect sequential UPI or gift-card payments for "file fees", "GST", and "bank release".',
    warningSigns: [
      'Winning a KBC draw or WhatsApp lottery you never entered',
      'Upfront fee, tax, or gift card requested before payout',
      'Excessive ALL CAPS, exclamation marks, and unofficial WhatsApp numbers',
    ],
    realStyleExample:
      'CONGRATULATIONS! You won ₹25,00,000 in KBC Lucky Draw! Send ₹5,000 processing charge to release cheque today.',
    preventionTips: [
      'Real sweepstakes deduct taxes from payouts; they never charge upfront UPI fees.',
      'Block the sender and alert relatives who forward lucky-draw audio clips.',
    ],
  },
  {
    id: 'tech-support',
    scamType: 'tech support',
    title: 'Fake Tech Support & Remote Access',
    shortTagline: 'Loud browser virus popups or spoofed helpline numbers requesting AnyDesk access.',
    severity: 'Critical',
    howItWorks:
      'Full-screen scareware popups or fake customer-care numbers from web searches convince victims to install remote-desktop software so attackers can drain accounts live.',
    warningSigns: [
      'Browser alert playing an alarm instructing you to dial "Microsoft/Apple Support"',
      'Support phone number copied from social media replies or unverified ads',
      'Agent insists on AnyDesk, TeamViewer, QuickSupport, or RustDesk',
    ],
    realStyleExample:
      'CRITICAL ALERT: Your Windows PC is infected with Trojan spyware! Call Microsoft Support immediately at +1-800-XXX-XXXX.',
    preventionTips: [
      'Close scareware tabs with Ctrl+W / Alt+F4 or force-quit the browser.',
      'Never grant remote screen control to anyone for banking or refund support.',
    ],
  },
  {
    id: 'romance',
    scamType: 'romance',
    title: 'Romance & Long-Con Trust Scams',
    shortTagline: 'Online affection or friendship that pivots into urgent customs, medical, or crypto requests.',
    severity: 'High',
    howItWorks:
      'Using stolen photos on dating apps or "wrong number" texts, scammers build deep emotional rapport over weeks before fabricating an emergency requiring untraceable transfers.',
    warningSigns: [
      'Rapid affection combined with constant excuses to avoid live video calls',
      'Claims of working abroad (oil rig, military, surgeon) facing sudden travel or customs fees',
      'Requests for gift cards, wire transfers, or crypto deposits',
    ],
    realStyleExample:
      'My darling, airport customs detained my gift box for you. Please pay ₹38,000 clearance fee today so they release it.',
    preventionTips: [
      'Never send money, gift cards, or crypto to someone you have only met online.',
      'Talk it over with a trusted friend before acting on urgent emotional pleas.',
    ],
  },
  {
    id: 'loan-app',
    scamType: 'loan app',
    title: 'Predatory Instant Loan Apps',
    shortTagline: 'Unregulated 5-minute loan apps that harvest contacts and photos for harassment.',
    severity: 'Critical',
    howItWorks:
      'Distributed via SMS APK links or rogue listings, these apps demand Contacts and Gallery access, charge punitive 7-day interest, and extort borrowers by messaging their contact list.',
    warningSigns: [
      'Promises "instant loan in 5 minutes, no CIBIL, zero paperwork" via SMS/APK',
      'Requests Contacts, Photo Gallery, and Call Log permissions',
      'No verifiable licensed bank or NBFC listed on the regulator’s directory',
    ],
    realStyleExample:
      'Instant ₹50,000 Loan Approved! Zero paperwork, no CIBIL needed. Download CashFast.apk now and get money in 5 mins.',
    preventionTips: [
      'Borrow only from regulated banks and licensed NBFC apps in official stores.',
      'Deny Contacts and Gallery permissions to any financial app.',
    ],
  },
];
