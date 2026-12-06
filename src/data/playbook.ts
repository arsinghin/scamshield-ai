import type { ScamType } from '../../shared/types.ts';

export interface PlaybookEntry {
  id: string;
  scamType: ScamType;
  title: string;
  shortTagline: string;
  severity: 'High' | 'Critical';
  howItWorks: string;
  warningSigns: string[];
  realStyleExample: string;
  preventionTips: string[];
}

export const SCAM_PLAYBOOK: PlaybookEntry[] = [
  {
    id: 'kyc-bank',
    scamType: 'KYC/bank impersonation',
    title: 'KYC & Bank Account Suspension Scam',
    shortTagline: 'Fake SMS/calls threatening to freeze your bank account or SIM unless you click a KYC link.',
    severity: 'Critical',
    howItWorks:
      'Attackers send urgent SMS or WhatsApp alerts posing as SBI, HDFC, ICICI, or Paytm claiming your PAN/KYC expired. The link leads to a fake net-banking login page that harvests credentials and OTPs, or asks you to install a malicious APK.',
    warningSigns: [
      'Short countdowns ("blocked within 24 hours") paired with a clickable URL',
      'Lookalike domains like sbi-kyc-update.xyz or bit.ly short links',
      'Caller asks for OTP or tells you to install AnyDesk / TeamViewer / APK files',
    ],
    realStyleExample:
      'Dear Customer, your HDFC account will be blocked today as PAN KYC is pending. Update now: http://hdfc-pan-kyc.xyz/verify',
    preventionTips: [
      'Banks never ask for KYC updates via SMS links or third-party APKs.',
      'Always open your official banking app manually or visit your branch.',
    ],
  },
  {
    id: 'upi-collect',
    scamType: 'UPI/payment request',
    title: 'UPI Collect Request & "Scan QR to Receive" Trap',
    shortTagline: 'Fraudulent buyers trick sellers into entering their UPI PIN claiming it is needed to receive funds.',
    severity: 'Critical',
    howItWorks:
      'Common on OLX, Facebook Marketplace, and fake refund calls. The scammer sends a UPI Collect Request or QR code and insists you must tap "Pay" and enter your PIN to "accept" incoming money—actually debiting your account.',
    warningSigns: [
      'Anyone claiming you must enter your UPI PIN or scan a QR code to RECEIVE money',
      'Buyer impersonating an army officer or corporate procurement agent in a hurry',
      'Sending a ₹1 or ₹5 test credit followed by a large collect request',
    ],
    realStyleExample:
      'I have sent ₹12,000 for your listing. Open GPay, approve the request, and enter your UPI PIN to receive money.',
    preventionTips: [
      'Golden Rule of UPI: PIN is ONLY for sending money, NEVER for receiving.',
      'Read the top banner in your UPI app—if it says "Paying to", decline immediately.',
    ],
  },
  {
    id: 'fake-job',
    scamType: 'fake job offer',
    title: 'Part-Time Task & Fake Job Offer Scam',
    shortTagline: 'Unsolicited WhatsApp/Telegram jobs paying thousands daily for liking videos or rating hotels.',
    severity: 'High',
    howItWorks:
      'Scammers pay small genuine amounts (₹150–₹500) for your first 2–3 easy tasks to build trust, then move you to Telegram "prepaid VIP tasks" where you must deposit larger sums to unlock fake profits—trapping your money.',
    warningSigns: [
      'Unsolicited job message from an unknown international number on WhatsApp/Telegram',
      'Unrealistic pay (₹5,000/day for 30 minutes) with zero interview',
      'Requires paying a "registration fee", "security deposit", or "prepaid task" recharge',
    ],
    realStyleExample:
      'Work from home part-time! Like 5 YouTube videos and earn ₹3,000–₹8,000 daily. Join our Telegram desk now.',
    preventionTips: [
      'Legitimate employers never ask candidates to pay money or recharge portals to earn salary.',
      'Block unsolicited WhatsApp recruiters and verify openings on the company’s official careers page.',
    ],
  },
  {
    id: 'digital-arrest',
    scamType: 'impersonation of authority',
    title: 'Authority Impersonation & "Digital Arrest" Scam',
    shortTagline: 'Fake police, CBI, Customs, or TRAI officers threatening arrest over video call unless you pay.',
    severity: 'Critical',
    howItWorks:
      'Victims receive automated calls claiming a FedEx parcel with illegal items or a SIM linked to money laundering was found in their name. Fraudsters dressed in fake uniforms keep victims isolated on Skype/WhatsApp video calls and force transfers to "verification accounts".',
    warningSigns: [
      'Claims of an "arrest warrant", "digital arrest", or "narcotics parcel" via phone/video call',
      'Demands that you stay on video call, stay silent, and tell no family members',
      'Orders transferring savings to an "RBI / Supreme Court safe verification account"',
    ],
    realStyleExample:
      'TRAI Notice: Your mobile number will be disconnected in 2 hours due to illegal activity. Press 9 to speak with Mumbai Cyber Crime.',
    preventionTips: [
      'Indian police, CBI, ED, and courts NEVER conduct "digital arrests" or demand money transfers over video calls.',
      'Hang up immediately, talk to a family member, and verify by calling 1930 or visiting your local police station.',
    ],
  },
  {
    id: 'phishing',
    scamType: 'phishing',
    title: 'Credential Phishing Emails & Lookalike Sites',
    shortTagline: 'Spoofed emails imitating Microsoft, Apple, PayPal, Netflix, or banks to steal passwords.',
    severity: 'High',
    howItWorks:
      'Spoofed emails warn of a failed payment, suspicious sign-in, or locked cloud storage. Clicking the button opens a pixel-perfect clone on a typosquatted or hijacked domain that captures your password and 2FA code in real time.',
    warningSigns: [
      'Sender display name says "PayPal" or "Apple" but actual email is a free Gmail or odd domain',
      'Reply-To address differs from the From domain, or SPF/DKIM fails',
      'Hovering the button shows a mismatched domain (e.g., paypa1-support.online)',
    ],
    realStyleExample:
      'From: "Apple Billing" <billing.notice@icloud-renew-fast.xyz> — Your iCloud storage payment failed. Update card now to prevent photo deletion.',
    preventionTips: [
      'Inspect the full sender address and root domain before clicking.',
      'Use a password manager—it refuses to auto-fill credentials on lookalike phishing domains.',
    ],
  },
  {
    id: 'smishing',
    scamType: 'smishing',
    title: 'SMS Phishing (Smishing) & Utility Disconnect Alerts',
    shortTagline: 'Urgent texts about electricity disconnection, traffic challans, or tax refunds.',
    severity: 'High',
    howItWorks:
      'Short text messages exploit everyday anxieties—power cutoff tonight, unpaid e-Challan, or expiring reward points—pushing victims to tap a shortened link or call a fake helpline number.',
    warningSigns: [
      'Sent from a personal 10-digit mobile number instead of an official sender ID',
      'Threatens electricity cutoff tonight at 9:30 PM unless you call a mobile number',
      'Contains shortened URLs (bit.ly, tinyurl) or .apk download links',
    ],
    realStyleExample:
      'Dear consumer your electricity power will be disconnected tonight at 9:30 PM because last month bill was not updated. Immediately call our officer 98XXXXXXXX.',
    preventionTips: [
      'Check bill and challan status only inside official utility/Parivahan portals or trusted UPI billers.',
      'Never call a personal mobile number listed inside a warning SMS.',
    ],
  },
  {
    id: 'delivery-parcel',
    scamType: 'delivery/parcel',
    title: 'Fake Parcel Delivery & Customs Fee Scam',
    shortTagline: 'Texts claiming your India Post, FedEx, DHL, or USPS package needs a small redelivery fee.',
    severity: 'High',
    howItWorks:
      'Even if you are expecting an order, attackers spray millions of fake delivery texts asking for ₹25–₹100 ($2) to "confirm address". The payment form steals your full card number and triggers a massive unauthorized OTP debit.',
    warningSigns: [
      'Unexpected courier alert with no merchant name or unrecognized tracking number',
      'Domain is not indiapost.gov.in, fedex.com, dhl.com, or usps.com',
      'Asks for card details and OTP for a tiny ₹25 or $1.99 redelivery charge',
    ],
    realStyleExample:
      'USPS/India Post: Delivery attempted today. Incomplete address. Confirm within 12h at https://parcel-redelivery-fee.click',
    preventionTips: [
      'Track packages only inside the shopping app (Amazon, Flipkart, etc.) where you ordered.',
      'Carefully read the EXACT debit amount inside every bank OTP SMS before entering it.',
    ],
  },
  {
    id: 'investment-crypto',
    scamType: 'investment/crypto',
    title: 'Crypto, Stock Tip & "Pig Butchering" Investment Scams',
    shortTagline: 'Fake WhatsApp trading groups and cloned investment apps showing fabricated high returns.',
    severity: 'Critical',
    howItWorks:
      'Scammers add you to "institutional IPO/stock" or crypto groups filled with shill bots bragging about 300% profits. They steer you onto a fake trading app where your dashboard shows huge paper profits—until you try to withdraw and they demand endless "tax" deposits.',
    warningSigns: [
      'Promises of guaranteed daily profits, doubled crypto, or "upper-circuit IPO quota"',
      'Asks you to download an unlisted trading app or send funds to rotating personal bank/USDT accounts',
      'Demands upfront "withdrawal tax" or "unlock fee" to release your balance',
    ],
    realStyleExample:
      'VIP Institutional Trading Group: Join Prof. Sharma’s AI stock picks for guaranteed 20% weekly returns. Deposit USDT today.',
    preventionTips: [
      'Verify every broker/advisor directly on SEBI, SEC, or FCA official registries.',
      'Never invest through WhatsApp/Telegram groups or apps outside official app stores.',
    ],
  },
  {
    id: 'lottery-prize',
    scamType: 'lottery/prize',
    title: 'Lottery, Lucky Draw & Cashback Prize Scams',
    shortTagline: 'Messages claiming you won ₹25 Lakh, an iPhone, or KBC lucky draw—just pay a small fee.',
    severity: 'High',
    howItWorks:
      'Fraudsters send fake certificates with Photoshopped celebrity logos claiming your number won a draw. To receive the winnings, they demand sequential payments for "file processing", "GST", and "RBI clearance".',
    warningSigns: [
      'You won a contest, KBC draw, or WhatsApp lottery you never entered',
      'Requires paying an advance fee, tax, or gift card before prize payout',
      'Heavy use of ALL CAPS, multiple exclamation marks, and fake government stamps',
    ],
    realStyleExample:
      'CONGRATULATIONS! You won ₹25,00,000 in KBC Lucky Draw! Send ₹5,000 processing charge to release cheque today.',
    preventionTips: [
      'Legitimate prizes never require upfront fees—taxes are deducted from winnings, never paid via UPI/gift cards.',
      'Ignore, block, and warn family members who forward lucky-draw audio clips.',
    ],
  },
  {
    id: 'tech-support',
    scamType: 'tech support',
    title: 'Fake Tech Support & Remote-Access Scam',
    shortTagline: 'Full-screen browser virus popups or fake customer care numbers demanding AnyDesk access.',
    severity: 'Critical',
    howItWorks:
      'Victims either see a loud fake "Windows Defender Virus Alert" popup or Google a fake customer care number for a bank/airline. The scammer instructs installing AnyDesk/QuickSupport to "process a refund", then empties bank accounts live.',
    warningSigns: [
      'Browser popup playing an alarm sound telling you to call "Microsoft/Apple Support"',
      'Customer service number found in random Google search snippets or social media comments',
      'Agent asks you to install AnyDesk, TeamViewer, QuickSupport, or RustDesk',
    ],
    realStyleExample:
      'CRITICAL ALERT: Your Windows PC is infected with Trojan spyware! Call Microsoft Support immediately at +1-800-XXX-XXXX.',
    preventionTips: [
      'Close fake virus popups via Ctrl+W / Alt+F4 / force-quitting your browser—never call the number shown.',
      'Never grant remote screen access to anyone for refunds, banking, or support.',
    ],
  },
  {
    id: 'romance',
    scamType: 'romance',
    title: 'Romance & Social-Engineering Trust Scams',
    shortTagline: 'Long-term online affection or friendship that turns into urgent financial or crypto emergencies.',
    severity: 'High',
    howItWorks:
      'Attackers use stolen photos on dating apps, matrimony portals, or "wrong number" texts to build deep emotional trust over weeks. Eventually, an urgent customs gift fee, medical crisis, or "easy crypto side hustle" appears.',
    warningSigns: [
      'Rapid declarations of love while consistently refusing live video calls or in-person meetings',
      'Claims to be working abroad (oil rig, doctor, military, crypto analyst) and needs emergency money',
      'Asks for gift cards, wire transfers, or crypto deposits you cannot trace',
    ],
    realStyleExample:
      'My darling, the airport customs detained my gift box with jewelry for you. Please pay ₹38,000 clearance fee today so they release it.',
    preventionTips: [
      'Never send money, gift cards, or crypto to someone you have only met online.',
      'Reverse-image search profile photos and talk openly with a trusted friend before sending funds.',
    ],
  },
  {
    id: 'loan-app',
    scamType: 'loan app',
    title: 'Predatory Instant Loan App Extortion',
    shortTagline: 'Unregulated 5-minute loan apps that harvest contacts and photos to blackmail borrowers.',
    severity: 'Critical',
    howItWorks:
      'Apps distributed via SMS links or rogue app listings promise instant zero-CIBIL loans. Upon installation, they demand access to your contacts, gallery, and SMS—then charge extreme 7-day interest and harass your entire contact list with morphed photos.',
    warningSigns: [
      'Promises "instant loan in 5 minutes, no CIBIL, no documents" via SMS/APK link',
      'App demands permissions for Contacts, Photo Gallery, and Call Logs',
      'Not backed by a registered NBFC or bank listed on the RBI website',
    ],
    realStyleExample:
      'Instant ₹50,000 Loan Approved! Zero paperwork, no CIBIL needed. Download CashFast.apk now and get money in 5 mins.',
    preventionTips: [
      'Borrow only from RBI/regulator-verified banks and licensed NBFC apps from official stores.',
      'Never grant Contacts or Gallery permissions to any financial or loan app.',
    ],
  },
];
