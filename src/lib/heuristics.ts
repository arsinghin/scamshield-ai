import { LIMITS, SCORE_THRESHOLDS } from '../config/constants.js';
import type {
  EmailHeaderSummary,
  HeuristicFinding,
  HeuristicReport,
  ScanInputType,
  ScamType,
} from '../types/index.js';

interface BrandEntry {
  name: string;
  canonicalRoots: string[];
  aliases: string[];
}

interface TextRule {
  id: string;
  title: string;
  explanation: string;
  pattern: RegExp;
  weight: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  scamHint?: ScamType;
  critical?: boolean;
}

const KNOWN_BRANDS: readonly BrandEntry[] = [
  { name: 'State Bank of India (SBI)', canonicalRoots: ['sbi.co.in', 'onlinesbi.sbi', 'sbicard.com'], aliases: ['sbi', 'onlinesbi', 'yono', 'yonosbi'] },
  { name: 'HDFC Bank', canonicalRoots: ['hdfcbank.com', 'hdfc.com'], aliases: ['hdfc', 'hdfcbank'] },
  { name: 'ICICI Bank', canonicalRoots: ['icicibank.com'], aliases: ['icici', 'icicibank'] },
  { name: 'Axis Bank', canonicalRoots: ['axisbank.com'], aliases: ['axisbank'] },
  { name: 'Kotak Mahindra Bank', canonicalRoots: ['kotak.com'], aliases: ['kotak', 'kotakbank'] },
  { name: 'Paytm', canonicalRoots: ['paytm.com'], aliases: ['paytm'] },
  { name: 'PhonePe', canonicalRoots: ['phonepe.com'], aliases: ['phonepe'] },
  { name: 'Google / Google Pay', canonicalRoots: ['google.com', 'google.co.in', 'accounts.google.com'], aliases: ['google', 'gpay', 'googlepay', 'gmail'] },
  { name: 'Amazon', canonicalRoots: ['amazon.com', 'amazon.in', 'amazon.co.uk'], aliases: ['amazon', 'amzn'] },
  { name: 'Flipkart', canonicalRoots: ['flipkart.com'], aliases: ['flipkart'] },
  { name: 'PayPal', canonicalRoots: ['paypal.com'], aliases: ['paypal'] },
  { name: 'Apple', canonicalRoots: ['apple.com', 'icloud.com'], aliases: ['apple', 'icloud', 'appleid'] },
  { name: 'Microsoft', canonicalRoots: ['microsoft.com', 'live.com', 'office.com', 'outlook.com'], aliases: ['microsoft', 'office365', 'onedrive'] },
  { name: 'Netflix', canonicalRoots: ['netflix.com'], aliases: ['netflix'] },
  { name: 'WhatsApp', canonicalRoots: ['whatsapp.com', 'wa.me'], aliases: ['whatsapp'] },
  { name: 'India Post', canonicalRoots: ['indiapost.gov.in'], aliases: ['indiapost', 'indpost'] },
  { name: 'FedEx', canonicalRoots: ['fedex.com'], aliases: ['fedex'] },
  { name: 'DHL', canonicalRoots: ['dhl.com'], aliases: ['dhl'] },
  { name: 'USPS', canonicalRoots: ['usps.com'], aliases: ['usps'] },
  { name: 'Income Tax India', canonicalRoots: ['incometax.gov.in', 'incometaxindia.gov.in'], aliases: ['incometax', 'epfo', 'uidai', 'aadhaar'] },
  { name: 'Binance', canonicalRoots: ['binance.com'], aliases: ['binance'] },
  { name: 'Coinbase', canonicalRoots: ['coinbase.com'], aliases: ['coinbase'] },
  { name: 'Chase Bank', canonicalRoots: ['chase.com'], aliases: ['chase'] },
  { name: 'Bank of America', canonicalRoots: ['bankofamerica.com'], aliases: ['bankofamerica', 'bofa'] },
  { name: 'HSBC', canonicalRoots: ['hsbc.com', 'hsbc.co.uk', 'hsbc.co.in'], aliases: ['hsbc'] },
  { name: 'HMRC', canonicalRoots: ['gov.uk'], aliases: ['hmrc'] },
];

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'cutt.ly', 'is.gd', 'shorturl.at',
  'rebrand.ly', 'ow.ly', 'tiny.cc', 'goo.gl', 'buff.ly', 'v.gd', 's.id', 'clck.ru',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'buzz', 'loan', 'win', 'gq', 'tk', 'ml', 'cf', 'ga',
  'vip', 'icu', 'cam', 'work', 'support', 'online', 'site', 'shop', 'info', 'cc', 'pw',
]);

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'proton.me', 'protonmail.com', 'icloud.com', 'rediffmail.com', 'mail.com',
]);

const TWO_LEVEL_SUFFIXES = new Set([
  'co.in', 'gov.in', 'nic.in', 'org.in', 'ac.in', 'net.in', 'co.uk', 'gov.uk',
  'org.uk', 'ac.uk', 'com.au', 'gov.au', 'co.nz', 'com.sg', 'co.za', 'com.br',
]);

const URL_PHISHING_KEYWORDS = [
  'kyc', 'verify', 'verification', 'update-pan', 'pan-update', 'suspend',
  'suspended', 'unlock', 'reactivate', 'secure-login', 'login-verify',
  'claim-prize', 'lucky-draw', 'refund-claim', 'customs-fee', 'parcel-hold',
  'bonus-claim', 'upi-collect', 'account-blocked',
];

const TEXT_RULES: readonly TextRule[] = [
  {
    id: 'text-otp-pin-harvest',
    title: 'Requests OTP, PIN, CVV, or remote-access app',
    explanation: 'No legitimate bank, courier, or buyer asks for your OTP, UPI PIN to receive funds, or screen-sharing apps like AnyDesk.',
    pattern: /\b(?:share\s+(?:the\s+|your\s+)?otp|send\s+(?:me\s+)?(?:the\s+)?otp|enter\s+(?:your\s+)?(?:upi\s+)?pin\s+to\s+receive|pin\s+to\s+claim|cvv|atm\s+pin|mpin|anydesk|teamviewer|quicksupport|rustdesk)\b/i,
    weight: 36,
    severity: 'critical',
    scamHint: 'UPI/payment request',
    critical: true,
  },
  {
    id: 'text-upi-collect-trick',
    title: 'UPI collect / "enter PIN to receive money" trap',
    explanation: 'On UPI, a PIN only authorizes money leaving your account—never receiving it.',
    pattern: /\b(?:scan\s+(?:this\s+|the\s+)?qr\s+(?:code\s+)?to\s+receive|accept\s+(?:the\s+)?(?:upi\s+)?collect\s+request\s+to\s+(?:get|receive)|approve\s+(?:payment|request)\s+to\s+receive|enter\s+pin\s+to\s+(?:get|receive|credit))\b/i,
    weight: 38,
    severity: 'critical',
    scamHint: 'UPI/payment request',
    critical: true,
  },
  {
    id: 'text-kyc-suspension',
    title: 'Account suspension / urgent KYC threat',
    explanation: 'Threatening an immediate bank or SIM freeze unless you follow a KYC link is a textbook banking phish.',
    pattern: /\b(?:kyc\s+(?:expired|pending|suspended|update|verification)|update\s+(?:your\s+)?(?:kyc|pan)|account\s+(?:will\s+be\s+|has\s+been\s+)?(?:blocked|suspended|frozen|deactivated|closed)|sim\s+(?:will\s+be\s+)?(?:blocked|deactivated))\b/i,
    weight: 28,
    severity: 'high',
    scamHint: 'KYC/bank impersonation',
  },
  {
    id: 'text-urgency-deadline',
    title: 'Artificial urgency & countdown pressure',
    explanation: 'Short deadlines ("within 24 hours", "today only") are engineered to stop you from verifying independently.',
    pattern: /\b(?:urgent|immediately|within\s+(?:2|6|12|24|48)\s+hours?|within\s+\d+\s+minutes?|today\s+only|act\s+now|last\s+(?:warning|chance|notice)|final\s+(?:warning|notice|reminder)|expires?\s+(?:today|tonight|soon))\b/i,
    weight: 16,
    severity: 'medium',
  },
  {
    id: 'text-authority-threat',
    title: 'Legal threat or authority impersonation ("digital arrest")',
    explanation: 'Police, courts, CBI, and Customs never conduct video-call arrests or demand settlement transfers via SMS/WhatsApp.',
    pattern: /\b(?:arrest\s+warrant|digital\s+arrest|legal\s+action|police\s+case|fir\s+registered|cbi|narcotics|customs\s+(?:seized|detained|clearance)|money\s+laundering|court\s+summons|trai\s+disconnect)\b/i,
    weight: 30,
    severity: 'critical',
    scamHint: 'impersonation of authority',
    critical: true,
  },
  {
    id: 'text-gift-card-payment',
    title: 'Payment demanded via gift cards or vouchers',
    explanation: 'Gift cards are irreversible and untraceable; legitimate organizations never collect fines or fees with them.',
    pattern: /\b(?:google\s+play\s+(?:gift\s+)?card|apple\s+gift\s+card|itunes\s+card|amazon\s+gift\s+card|steam\s+(?:gift\s+)?card|voucher\s+code|scratch\s+the\s+back)\b/i,
    weight: 34,
    severity: 'critical',
    scamHint: 'tech support',
    critical: true,
  },
  {
    id: 'text-crypto-guaranteed-roi',
    title: 'Guaranteed crypto or investment returns',
    explanation: 'Promises of guaranteed daily profits or doubled crypto are hallmarks of investment and pig-butchering scams.',
    pattern: /\b(?:guaranteed\s+(?:profit|return|returns|income)|double\s+your\s+(?:money|crypto|investment)|(?:2x|3x|5x|10x)\s+returns?|daily\s+(?:roi|profit|returns)|usdt\s+(?:deposit|mining|task)|vip\s+(?:trading|signal)\s+group|risk[- ]free\s+(?:profit|trading))\b/i,
    weight: 32,
    severity: 'high',
    scamHint: 'investment/crypto',
  },
  {
    id: 'text-advance-fee-payment',
    title: 'Upfront processing, customs, or registration fee',
    explanation: 'Asking for an upfront fee to unlock a prize, job, loan, or parcel is classic advance-fee fraud.',
    pattern: /\b(?:processing\s+fee|registration\s+fee|refundable\s+(?:deposit|fee)|customs\s+(?:duty|fee|charge)|clearance\s+fee|security\s+deposit|release\s+fee|activation\s+fee|prepaid\s+task)\b/i,
    weight: 26,
    severity: 'high',
  },
  {
    id: 'text-lottery-prize',
    title: 'Unsolicited lottery, lucky draw, or prize claim',
    explanation: 'You cannot win a draw you never entered. Prize notices are hooks to harvest fees or identity papers.',
    pattern: /\b(?:congratulations!?\s+you\s+(?:have\s+)?won|lucky\s+draw\s+winner|kbc\s+(?:winner|lottery)|whatsapp\s+lottery|claim\s+your\s+(?:prize|reward|winnings)|won\s+(?:₹|rs\.?|\$|£)?\s?\d[\d,]*\s*(?:lakh|lakhs|crore|million|thousand)?)\b/i,
    weight: 30,
    severity: 'high',
    scamHint: 'lottery/prize',
  },
  {
    id: 'text-fake-job-task',
    title: 'Too-good-to-be-true part-time / task job offer',
    explanation: 'Unsolicited offers paying thousands per day for liking videos or rating listings lure victims into prepaid task traps.',
    pattern: /\b(?:part[- ]time\s+job|work\s+from\s+home.{0,35}(?:₹|rs\.?|\$)\s?\d{3,}|earn\s+(?:₹|rs\.?|\$)\s?\d[\d,]*\s*(?:per\s+day|daily|weekly)|like\s+(?:and\s+)?subscribe.{0,25}(?:earn|paid)|telegram\s+(?:receptionist|mentor|task)|no\s+experience\s+needed.{0,30}(?:earn|daily))\b/i,
    weight: 28,
    severity: 'high',
    scamHint: 'fake job offer',
  },
  {
    id: 'text-parcel-delivery',
    title: 'Suspicious parcel delivery or address re-confirmation',
    explanation: 'Fake courier notices use a small redelivery fee to capture full card details and trigger large OTP debits.',
    pattern: /\b(?:parcel\s+(?:is\s+)?(?:on\s+hold|detained|suspended|returned)|delivery\s+(?:attempt\s+)?failed.{0,35}(?:update|confirm|fee)|incomplete\s+address.{0,30}(?:link|update)|redelivery\s+fee)\b/i,
    weight: 24,
    severity: 'high',
    scamHint: 'delivery/parcel',
  },
  {
    id: 'text-instant-loan-app',
    title: 'Predatory instant loan / zero-document offer',
    explanation: 'Unregulated loan apps promise 5-minute approvals, then harvest contacts and photos for extortion.',
    pattern: /\b(?:instant\s+loan\s+approved|pre[- ]approved\s+loan.{0,30}(?:download|apk|link)|loan\s+in\s+5\s+minutes|no\s+cibil\s+required)\b/i,
    weight: 22,
    severity: 'medium',
    scamHint: 'loan app',
  },
];

function computeLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (m > LIMITS.MAX_LEVENSHTEIN_LEN || n > LIMITS.MAX_LEVENSHTEIN_LEN) {
    return LIMITS.MAX_LEVENSHTEIN_LEN;
  }
  if (Math.abs(m - n) > 4) return Math.abs(m - n);

  const shorter = m <= n ? a : b;
  const longer = m <= n ? b : a;
  let prev = Array.from({ length: shorter.length + 1 }, (_, i) => i);
  let curr = new Array<number>(shorter.length + 1).fill(0);

  for (let i = 1; i <= longer.length; i += 1) {
    curr[0] = i;
    const chL = longer[i - 1];
    for (let j = 1; j <= shorter.length; j += 1) {
      const cost = chL === shorter[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }
  return prev[shorter.length]!;
}

/** Extracts the registrable domain (eTLD+1), accounting for common two-level public suffixes like `.co.in`. */
export function getRegistrableDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/\.+$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const secondLast = parts[parts.length - 2] ?? '';
  const last = parts[parts.length - 1] ?? '';
  const lastTwo = `${secondLast}.${last}`;
  if (TWO_LEVEL_SUFFIXES.has(lastTwo) && parts.length >= 3) {
    const thirdLast = parts[parts.length - 3] ?? '';
    return `${thirdLast}.${lastTwo}`;
  }
  return lastTwo;
}

function isIpHost(hostname: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname)) {
    return hostname.split('.').every((octet) => Number(octet) >= 0 && Number(octet) <= 255);
  }
  return hostname.includes(':') && /^\[?[0-9a-fA-F:]+\]?$/.test(hostname);
}

function hasHomoglyphOrMixedScript(str: string): boolean {
  if (/[\u0400-\u04FF\u0370-\u03FF]/.test(str)) return true;
  return /[\u200B-\u200D\uFEFF\uFF01-\uFF5E]/.test(str);
}

/** Extracts explicit HTTP(S)/www links and bare suspicious domains from free-form text. */
export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = new Set<string>();
  const urlRegex = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+/gi;
  let match = urlRegex.exec(text);
  while (match !== null) {
    matches.add(match[0].replace(/[),.;!?]+$/, ''));
    match = urlRegex.exec(text);
  }

  const bareRegex =
    /\b([a-zA-Z0-9-]{2,}\.(?:xyz|top|click|buzz|loan|win|gq|tk|ml|cf|vip|icu|online|site|support|shop|co\.in|com|net|org)(?:\/[^\s<>"{}|\\^`[\]]*)?)\b/gi;
  let bareMatch = bareRegex.exec(text);
  while (bareMatch !== null) {
    const candidate = (bareMatch[1] ?? '').replace(/[),.;!?]+$/, '');
    const prevChar = bareMatch.index > 0 ? text[bareMatch.index - 1] : '';
    if (candidate && prevChar !== '@' && !Array.from(matches).some((u) => u.includes(candidate))) {
      matches.add(candidate);
    }
    bareMatch = bareRegex.exec(text);
  }

  return Array.from(matches).slice(0, LIMITS.MAX_EXTRACTED_URLS);
}

function checkBrandSpoofingInUrl(
  trimmed: string,
  hostname: string,
  registrable: string,
  subdomains: string,
  fullPathAndQuery: string
): { finding: HeuristicFinding | null; brandName: string | null } {
  const rootLabel = registrable.split('.')[0] ?? registrable;
  const cleanRoot = rootLabel.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');

  for (const brand of KNOWN_BRANDS) {
    const isOfficial = brand.canonicalRoots.some((r) => hostname === r || hostname.endsWith(`.${r}`));
    if (isOfficial) continue;

    const inSub = brand.aliases.some((a) => a.length >= 3 && subdomains.includes(a));
    const inPath = brand.aliases.some((a) => a.length >= 4 && fullPathAndQuery.includes(a));
    if (inSub || inPath) {
      return {
        brandName: brand.name,
        finding: {
          id: `url-brand-misplaced-${brand.aliases[0] ?? 'brand'}`,
          category: 'url',
          title: `${brand.name} name used on an unofficial domain`,
          explanation: `The link places "${brand.name}" in the ${inSub ? 'subdomain' : 'path'}, but the real site is "${registrable}", not ${brand.canonicalRoots[0] ?? 'the official domain'}.`,
          evidence: trimmed,
          weight: 34,
          severity: 'critical',
        },
      };
    }

    const embedded = brand.aliases.some(
      (a) => a.length >= 3 && rootLabel.includes(a) && !brand.canonicalRoots.includes(registrable)
    );
    if (embedded) {
      return {
        brandName: brand.name,
        finding: {
          id: `url-brand-lookalike-${brand.aliases[0] ?? 'brand'}`,
          category: 'url',
          title: `Lookalike domain impersonating ${brand.name}`,
          explanation: `"${registrable}" embeds "${brand.name}" inside an unofficial domain. Official links use ${brand.canonicalRoots[0] ?? 'their primary domain'}.`,
          evidence: registrable,
          weight: 36,
          severity: 'critical',
        },
      };
    }

    const typo = brand.aliases.find((a) => {
      if (a.length < 4) return false;
      const dist = computeLevenshtein(cleanRoot, a);
      return dist <= (a.length >= 6 ? 2 : 1);
    });
    if (typo) {
      return {
        brandName: brand.name,
        finding: {
          id: `url-typosquat-${typo}`,
          category: 'url',
          title: `Typosquatted lookalike of ${brand.name}`,
          explanation: `"${registrable}" is spelled almost identically to "${typo}" to pass a quick glance.`,
          evidence: registrable,
          weight: 36,
          severity: 'critical',
        },
      };
    }
  }

  return { finding: null, brandName: null };
}

/** Deterministic URL analyzer result. */
export interface UrlHeuristicOutcome {
  findings: HeuristicFinding[];
  impersonatedBrand: string | null;
  critical: boolean;
}

/** Inspects a URL for homoglyphs, punycode, IP hosts, @ tricks, shorteners, suspicious TLDs, and brand spoofing. */
export function analyzeUrl(rawUrl: string): UrlHeuristicOutcome {
  const findings: HeuristicFinding[] = [];
  let impersonatedBrand: string | null = null;
  let critical = false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return { findings, impersonatedBrand, critical };

  if (hasHomoglyphOrMixedScript(trimmed)) {
    critical = true;
    findings.push({
      id: `url-homoglyph-${trimmed.slice(0, 24)}`,
      category: 'url',
      title: 'Lookalike Unicode characters (homoglyph attack)',
      explanation: 'Mixes non-Latin lookalike characters (such as Cyrillic or Greek letters) to mimic a trusted domain.',
      evidence: trimmed,
      weight: 38,
      severity: 'critical',
    });
  }

  const authorityPart = trimmed.replace(/^https?:\/\//i, '').split('/')[0] ?? '';
  if (authorityPart.includes('@')) {
    critical = true;
    findings.push({
      id: `url-at-trick-${authorityPart.slice(0, 20)}`,
      category: 'url',
      title: 'Deceptive "@" address-masking trick',
      explanation: 'Browsers ignore everything before "@", letting scammers show a trusted brand while routing you elsewhere.',
      evidence: trimmed,
      weight: 40,
      severity: 'critical',
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    findings.push({
      id: `url-malformed-${trimmed.slice(0, 20)}`,
      category: 'url',
      title: 'Malformed or obfuscated link structure',
      explanation: 'Irregular URL syntax is frequently used to evade automated link scanners.',
      evidence: trimmed,
      weight: 16,
      severity: 'medium',
    });
    return { findings, impersonatedBrand, critical };
  }

  const hostname = parsed.hostname.toLowerCase();
  const registrable = getRegistrableDomain(hostname);
  const tld = registrable.split('.').pop() ?? '';
  const subdomains = hostname.slice(0, Math.max(0, hostname.length - registrable.length)).replace(/\.$/, '');
  const fullPathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();

  if (/^http:\/\//i.test(trimmed)) {
    findings.push({
      id: `url-no-https-${hostname}`,
      category: 'url',
      title: 'Unencrypted HTTP link (missing HTTPS)',
      explanation: 'Legitimate banks, payment portals, and login pages enforce HTTPS encryption.',
      evidence: trimmed,
      weight: 14,
      severity: 'medium',
    });
  }

  if (hostname.includes('xn--')) {
    critical = true;
    findings.push({
      id: `url-punycode-${hostname}`,
      category: 'url',
      title: 'Punycode (IDN) encoded domain',
      explanation: 'Uses "xn--" encoding, frequently abused to register visually identical lookalike domains.',
      evidence: hostname,
      weight: 34,
      severity: 'critical',
    });
  }

  if (isIpHost(hostname)) {
    critical = true;
    findings.push({
      id: `url-ip-host-${hostname}`,
      category: 'url',
      title: 'Direct IP address instead of a domain name',
      explanation: 'Legitimate companies do not ask customers to log in or pay via a raw numeric IP address.',
      evidence: trimmed,
      weight: 36,
      severity: 'critical',
    });
  }

  if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(registrable)) {
    findings.push({
      id: `url-shortener-${hostname}`,
      category: 'url',
      title: 'Shortened URL hides real destination',
      explanation: 'Conceals the true website domain so you cannot inspect where the link leads before opening it.',
      evidence: trimmed,
      weight: 18,
      severity: 'medium',
    });
  }

  if (SUSPICIOUS_TLDS.has(tld)) {
    findings.push({
      id: `url-suspicious-tld-${tld}`,
      category: 'url',
      title: `High-abuse top-level domain (.${tld})`,
      explanation: `The ".${tld}" extension is heavily used in disposable phishing and fake-offer campaigns.`,
      evidence: registrable,
      weight: 16,
      severity: 'medium',
    });
  }

  const subLabels = subdomains ? subdomains.split('.').filter((s) => s !== 'www') : [];
  if (subLabels.length >= 2) {
    findings.push({
      id: `url-deep-subdomains-${hostname}`,
      category: 'url',
      title: 'Excessive nested subdomains',
      explanation: 'Deep subdomain chains push the true attacker domain off-screen on mobile browsers.',
      evidence: hostname,
      weight: 16,
      severity: 'medium',
    });
  }

  const brandCheck = checkBrandSpoofingInUrl(trimmed, hostname, registrable, subdomains, fullPathAndQuery);
  if (brandCheck.finding) {
    critical = true;
    impersonatedBrand = brandCheck.brandName;
    findings.push(brandCheck.finding);
  }

  const matchedKeywords = URL_PHISHING_KEYWORDS.filter((kw) => `${hostname}${fullPathAndQuery}`.includes(kw));
  if (matchedKeywords.length > 0) {
    findings.push({
      id: `url-keywords-${matchedKeywords[0] ?? 'kw'}`,
      category: 'url',
      title: 'Phishing action keywords inside link',
      explanation: `Contains verification or urgency words (${matchedKeywords.slice(0, 3).join(', ')}) typical of credential-harvesting pages.`,
      evidence: trimmed,
      weight: Math.min(24, 12 + matchedKeywords.length * 4),
      severity: matchedKeywords.length >= 2 ? 'high' : 'medium',
    });
  }

  return { findings, impersonatedBrand, critical };
}

function extractEvidenceWindow(text: string, match: RegExpExecArray): string {
  const start = Math.max(0, match.index - 18);
  const end = Math.min(text.length, match.index + match[0].length + 24);
  const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return snippet || match[0];
}

/** Deterministic text heuristic outcome. */
export interface TextHeuristicOutcome {
  findings: HeuristicFinding[];
  suggestedScamType: ScamType;
  impersonatedEntity: string | null;
  critical: boolean;
}

/** Evaluates message copy for urgency, credential traps, payment pressure, and brand references. */
export function analyzeText(text: string): TextHeuristicOutcome {
  const findings: HeuristicFinding[] = [];
  let suggestedScamType: ScamType = 'other';
  let topWeight = 0;
  let impersonatedEntity: string | null = null;
  let critical = false;
  if (!text.trim()) return { findings, suggestedScamType, impersonatedEntity, critical };

  for (const rule of TEXT_RULES) {
    const match = new RegExp(rule.pattern.source, rule.pattern.flags).exec(text);
    if (!match) continue;
    if (rule.critical) critical = true;
    if (rule.scamHint && rule.weight > topWeight) {
      suggestedScamType = rule.scamHint;
      topWeight = rule.weight;
    }
    findings.push({
      id: rule.id,
      category: 'text',
      title: rule.title,
      explanation: rule.explanation,
      evidence: extractEvidenceWindow(text, match),
      weight: rule.weight,
      severity: rule.severity,
    });
  }

  const words = text.split(/\s+/).filter((w) => /[a-zA-Z]{4,}/.test(w));
  const capsWords = words.filter((w) => {
    const letters = w.replace(/[^a-zA-Z]/g, '');
    return letters.length >= 4 && letters === letters.toUpperCase();
  });
  if (words.length >= 6 && capsWords.length >= 3 && capsWords.length / words.length >= 0.25) {
    findings.push({
      id: 'text-all-caps',
      category: 'text',
      title: 'Excessive ALL CAPS pressure language',
      explanation: 'Heavy ALL CAPS formatting is a common panic-inducing social-engineering cue.',
      evidence: capsWords.slice(0, 4).join(' '),
      weight: 8,
      severity: 'low',
    });
  }

  const punctMatch = /([!?]{3,})/.exec(text);
  if (punctMatch) {
    findings.push({
      id: 'text-excessive-punctuation',
      category: 'text',
      title: 'Sensational punctuation pattern',
      explanation: 'Repeated exclamation or question marks rarely appear in official bank or utility alerts.',
      evidence: extractEvidenceWindow(text, punctMatch),
      weight: 6,
      severity: 'low',
    });
  }

  const genericGreeting = /\b(dear\s+(?:customer|user|valued\s+member|account\s+holder|beneficiary|sir\/madam))\b/i.exec(text);
  if (genericGreeting && findings.some((f) => f.weight >= 16)) {
    findings.push({
      id: 'text-generic-greeting',
      category: 'text',
      title: 'Impersonal greeting paired with urgent action',
      explanation: 'Mass phishing uses generic greetings like "Dear Customer" while demanding immediate account action.',
      evidence: genericGreeting[0],
      weight: 8,
      severity: 'low',
    });
  }

  const lower = text.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (
      brand.aliases.some((alias) => {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
      })
    ) {
      impersonatedEntity = brand.name;
      break;
    }
  }

  return { findings, suggestedScamType, impersonatedEntity, critical };
}

function parseHeaderField(raw: string, headerName: string): string | undefined {
  const prefix = `${headerName.toLowerCase()}:`;
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    if (line.trim() === '') break;
    if (line.toLowerCase().startsWith(prefix)) {
      const value = line.slice(prefix.length).trim().slice(0, LIMITS.MAX_HEADER_LINE_CHARS);
      return value || undefined;
    }
  }
  return undefined;
}

function isValidEmailDomain(domain: string): boolean {
  if (!domain || domain.length > LIMITS.MAX_DOMAIN_CHARS || domain.includes('..')) return false;
  const labels = domain.split('.');
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1] ?? '';
  if (!/^[a-z]{2,63}$/.test(tld)) return false;
  return labels.every(
    (label) => label.length >= 1 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  );
}

function extractEmailDomain(headerValue?: string): string | null {
  if (!headerValue) return null;
  const bounded = headerValue.slice(0, LIMITS.MAX_HEADER_LINE_CHARS);
  const atIdx = bounded.lastIndexOf('@');
  if (atIdx <= 0 || atIdx >= bounded.length - 1) return null;

  const afterAt = bounded.slice(atIdx + 1);
  let end = 0;
  while (end < afterAt.length && /[a-zA-Z0-9.-]/.test(afterAt[end] ?? '')) {
    end += 1;
  }
  const candidate = afterAt.slice(0, end).toLowerCase().replace(/\.+$/, '');
  return isValidEmailDomain(candidate) ? candidate : null;
}

/** Deterministic email header forensics result. */
export interface EmailHeaderOutcome {
  findings: HeuristicFinding[];
  summary: EmailHeaderSummary;
  impersonatedEntity: string | null;
  critical: boolean;
}

/** Parses raw email headers for From/Reply-To/Return-Path mismatches, display-name spoofing, and SPF/DKIM/DMARC failures. */
export function analyzeEmailHeaders(rawEmail: string): EmailHeaderOutcome {
  const findings: HeuristicFinding[] = [];
  let impersonatedEntity: string | null = null;
  let critical = false;

  const from = parseHeaderField(rawEmail, 'From');
  const replyTo = parseHeaderField(rawEmail, 'Reply-To');
  const returnPath = parseHeaderField(rawEmail, 'Return-Path');
  const subject = parseHeaderField(rawEmail, 'Subject');
  const authResults = parseHeaderField(rawEmail, 'Authentication-Results') ?? '';
  const receivedSpf = parseHeaderField(rawEmail, 'Received-SPF') ?? '';
  const combinedAuth = `${authResults} ${receivedSpf}`.toLowerCase();

  const fromRoot = extractEmailDomain(from) ? getRegistrableDomain(extractEmailDomain(from)!) : null;
  const replyToRoot = extractEmailDomain(replyTo) ? getRegistrableDomain(extractEmailDomain(replyTo)!) : null;
  const returnPathRoot = extractEmailDomain(returnPath) ? getRegistrableDomain(extractEmailDomain(returnPath)!) : null;

  let hasMismatch = false;
  if (fromRoot && replyToRoot && fromRoot !== replyToRoot) {
    hasMismatch = true;
    critical = true;
    findings.push({
      id: 'email-replyto-mismatch',
      category: 'email_header',
      title: 'Sender and Reply-To domains do not match',
      explanation: `Email claims to be from "${fromRoot}", but replies go to "${replyToRoot}".`,
      evidence: `From: ${from} | Reply-To: ${replyTo}`,
      weight: 30,
      severity: 'critical',
    });
  }

  if (fromRoot && returnPathRoot && fromRoot !== returnPathRoot) {
    hasMismatch = true;
    findings.push({
      id: 'email-returnpath-mismatch',
      category: 'email_header',
      title: 'From and Return-Path domain mismatch',
      explanation: `Visible sender ("${fromRoot}") differs from envelope Return-Path ("${returnPathRoot}").`,
      evidence: `From: ${from} | Return-Path: ${returnPath}`,
      weight: 20,
      severity: 'high',
    });
  }

  if (from && fromRoot) {
    const displayName = from.split('<')[0]?.toLowerCase() ?? '';
    for (const brand of KNOWN_BRANDS) {
      if (brand.aliases.some((a) => displayName.includes(a)) && !brand.canonicalRoots.includes(fromRoot)) {
        impersonatedEntity = brand.name;
        hasMismatch = true;
        critical = true;
        findings.push({
          id: `email-brand-spoof-${brand.aliases[0] ?? 'brand'}`,
          category: 'email_header',
          title: `Display name impersonates ${brand.name}`,
          explanation: `Display name claims ${brand.name}, but the actual address uses "${fromRoot}"${FREE_WEBMAIL_DOMAINS.has(fromRoot) ? ' (free webmail)' : ''}.`,
          evidence: `From: ${from}`,
          weight: 36,
          severity: 'critical',
        });
        break;
      }
    }
  }

  let spfStatus: EmailHeaderSummary['spfStatus'] = 'unknown';
  if (/spf=fail|\bfail\b/.test(combinedAuth) && combinedAuth.includes('spf')) {
    spfStatus = 'fail';
    critical = true;
    findings.push({
      id: 'email-spf-fail',
      category: 'email_header',
      title: 'SPF email authentication failed',
      explanation: 'Sending server is not authorized to send mail for the claimed domain.',
      evidence: authResults || receivedSpf,
      weight: 32,
      severity: 'critical',
    });
  } else if (/spf=softfail|softfail/.test(combinedAuth)) {
    spfStatus = 'softfail';
    findings.push({
      id: 'email-spf-softfail',
      category: 'email_header',
      title: 'SPF authentication soft-failed',
      explanation: 'Sending server is not explicitly authorized by the domain owner.',
      evidence: authResults || receivedSpf,
      weight: 18,
      severity: 'high',
    });
  } else if (/spf=pass/.test(combinedAuth)) {
    spfStatus = 'pass';
  }

  let dkimStatus: EmailHeaderSummary['dkimStatus'] = 'unknown';
  if (/dkim=fail/.test(combinedAuth)) {
    dkimStatus = 'fail';
    findings.push({
      id: 'email-dkim-fail',
      category: 'email_header',
      title: 'DKIM cryptographic signature failed',
      explanation: 'Email signature failed verification; the message may have been forged or altered.',
      evidence: authResults,
      weight: 28,
      severity: 'high',
    });
  } else if (/dkim=pass/.test(combinedAuth)) {
    dkimStatus = 'pass';
  }

  let dmarcStatus: EmailHeaderSummary['dmarcStatus'] = 'unknown';
  if (/dmarc=fail/.test(combinedAuth)) {
    dmarcStatus = 'fail';
    critical = true;
    findings.push({
      id: 'email-dmarc-fail',
      category: 'email_header',
      title: 'DMARC domain alignment failed',
      explanation: 'DMARC failed, strongly indicating sender domain spoofing.',
      evidence: authResults,
      weight: 30,
      severity: 'critical',
    });
  } else if (/dmarc=pass/.test(combinedAuth)) {
    dmarcStatus = 'pass';
  }

  return {
    findings,
    summary: { from, replyTo, returnPath, subject, spfStatus, dkimStatus, dmarcStatus, hasMismatch },
    impersonatedEntity,
    critical,
  };
}

/** Step 1 of the hybrid pipeline: runs all applicable deterministic checks and produces a capped 0–100 score. */
export function runHeuristics(inputType: ScanInputType, content: string): HeuristicReport {
  const findings: HeuristicFinding[] = [];
  let extractedUrls: string[];
  let emailHeaderSummary: EmailHeaderSummary | undefined;
  let suggestedScamType: ScamType = inputType === 'url' ? 'phishing' : 'other';
  let impersonatedEntity: string | null = null;
  let criticalTriggered = false;
  const trimmed = content.trim();

  if (inputType === 'url') {
    extractedUrls = trimmed ? [trimmed] : [];
    const urlRes = analyzeUrl(trimmed);
    findings.push(...urlRes.findings);
    impersonatedEntity = urlRes.impersonatedBrand;
    criticalTriggered = urlRes.critical;
  } else {
    if (inputType === 'email') {
      const headerRes = analyzeEmailHeaders(trimmed);
      findings.push(...headerRes.findings);
      emailHeaderSummary = headerRes.summary;
      impersonatedEntity = headerRes.impersonatedEntity;
      if (headerRes.critical) criticalTriggered = true;
      if (headerRes.findings.length > 0) suggestedScamType = 'phishing';
    }

    const textRes = analyzeText(trimmed);
    findings.push(...textRes.findings);
    if (textRes.suggestedScamType !== 'other') suggestedScamType = textRes.suggestedScamType;
    if (!impersonatedEntity && textRes.impersonatedEntity) impersonatedEntity = textRes.impersonatedEntity;
    if (textRes.critical) criticalTriggered = true;

    extractedUrls = extractUrlsFromText(trimmed);
    for (const url of extractedUrls) {
      const urlRes = analyzeUrl(url);
      findings.push(...urlRes.findings);
      if (!impersonatedEntity && urlRes.impersonatedBrand) impersonatedEntity = urlRes.impersonatedBrand;
      if (urlRes.critical) criticalTriggered = true;
      if (urlRes.findings.length > 0 && suggestedScamType === 'other') {
        suggestedScamType = inputType === 'text' ? 'smishing' : 'phishing';
      }
    }
  }

  const deduped = Array.from(new Map(findings.map((f) => [f.id, f])).values());
  const rawSum = deduped.reduce((acc, f) => acc + f.weight, 0);
  let score = Math.min(SCORE_THRESHOLDS.MAX_SCORE, Math.round(rawSum));
  if (criticalTriggered && score < SCORE_THRESHOLDS.CRITICAL_HEURISTIC_FLOOR) {
    score = SCORE_THRESHOLDS.CRITICAL_HEURISTIC_FLOOR;
  }

  return {
    score,
    findings: deduped,
    extractedUrls,
    emailHeaderSummary,
    suggestedScamType,
    impersonatedEntity,
    criticalTriggered,
  };
}
