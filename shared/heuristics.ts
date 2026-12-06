import type {
  EmailHeaderSummary,
  HeuristicFinding,
  HeuristicReport,
  ScanInputType,
  ScamType,
} from './types.ts';

interface BrandEntry {
  name: string;
  canonicalRoots: string[];
  aliases: string[];
}

const KNOWN_BRANDS: BrandEntry[] = [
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
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'shorturl.at',
  'rebrand.ly',
  'ow.ly',
  'tiny.cc',
  'goo.gl',
  'buff.ly',
  'v.gd',
  's.id',
  'clck.ru',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'buzz',
  'loan',
  'win',
  'gq',
  'tk',
  'ml',
  'cf',
  'ga',
  'vip',
  'icu',
  'cam',
  'work',
  'support',
  'online',
  'site',
  'shop',
  'info',
  'cc',
  'pw',
  'club',
  'rest',
  'bar',
]);

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'proton.me',
  'protonmail.com',
  'icloud.com',
  'rediffmail.com',
  'mail.com',
  'yandex.com',
]);

const TWO_LEVEL_PUBLIC_SUFFIXES = new Set([
  'co.in',
  'gov.in',
  'nic.in',
  'org.in',
  'ac.in',
  'net.in',
  'co.uk',
  'gov.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'gov.au',
  'co.nz',
  'com.sg',
  'co.za',
  'com.br',
]);

const URL_PHISHING_KEYWORDS = [
  'kyc',
  'verify',
  'verification',
  'update-pan',
  'pan-update',
  'suspend',
  'suspended',
  'unlock',
  'reactivate',
  'secure-login',
  'login-verify',
  'claim-prize',
  'lucky-draw',
  'refund-claim',
  'customs-fee',
  'parcel-hold',
  'bonus-claim',
  'upi-collect',
  'account-blocked',
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function getRegistrableDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/\.+$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (TWO_LEVEL_PUBLIC_SUFFIXES.has(lastTwo) && parts.length >= 3) {
    return `${parts[parts.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

function getDomainLabel(registrable: string): string {
  return registrable.split('.')[0] ?? registrable;
}

function isIpHost(hostname: string): boolean {
  const ipv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  const ipv6 = /^\[?[0-9a-fA-F:]+\]?$/;
  if (ipv4.test(hostname)) {
    return hostname.split('.').every((octet) => Number(octet) >= 0 && Number(octet) <= 255);
  }
  return hostname.includes(':') && ipv6.test(hostname);
}

function hasHomoglyphOrMixedScript(str: string): boolean {
  // Cyrillic or Greek characters mixed with Latin, or non-ASCII confusables in hostname
  const hasLatin = /[a-zA-Z]/.test(str);
  const hasCyrillicOrGreek = /[\u0400-\u04FF\u0370-\u03FF]/.test(str);
  if (hasLatin && hasCyrillicOrGreek) return true;
  if (hasCyrillicOrGreek) return true;
  // Special confusable characters like zero-width or fullwidth
  return /[\u200B-\u200D\uFEFF\uFF01-\uFF5E]/.test(str);
}

export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = new Set<string>();
  const urlRegex = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+/gi;
  let match: RegExpExecArray | null = urlRegex.exec(text);
  while (match !== null) {
    const cleaned = match[0].replace(/[),.;!?]+$/, '');
    matches.add(cleaned);
    match = urlRegex.exec(text);
  }

  // Also detect bare suspicious domains (e.g., sbi-kyc-update.xyz/login)
  const bareDomainRegex =
    /\b([a-zA-Z0-9-]{2,}\.(?:xyz|top|click|buzz|loan|win|gq|tk|ml|cf|vip|icu|online|site|support|shop|co\.in|com|net|org)(?:\/[^\s<>"{}|\\^`[\]]*)?)\b/gi;
  let bareMatch: RegExpExecArray | null = bareDomainRegex.exec(text);
  while (bareMatch !== null) {
    const candidate = bareMatch[1].replace(/[),.;!?]+$/, '');
    // Skip if already part of an email address (preceded by @)
    const idx = bareMatch.index;
    const prevChar = idx > 0 ? text[idx - 1] : '';
    if (prevChar !== '@' && !Array.from(matches).some((u) => u.includes(candidate))) {
      matches.add(candidate);
    }
    bareMatch = bareDomainRegex.exec(text);
  }

  return Array.from(matches).slice(0, 10);
}

export interface UrlHeuristicOutcome {
  findings: HeuristicFinding[];
  impersonatedBrand: string | null;
  critical: boolean;
}

export function analyzeUrl(rawUrl: string): UrlHeuristicOutcome {
  const findings: HeuristicFinding[] = [];
  let impersonatedBrand: string | null = null;
  let critical = false;

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { findings, impersonatedBrand, critical };
  }

  // Check raw string for homoglyphs BEFORE URL normalization converts to punycode
  if (hasHomoglyphOrMixedScript(trimmed)) {
    critical = true;
    findings.push({
      id: `url-homoglyph-${trimmed.slice(0, 24)}`,
      category: 'url',
      title: 'Lookalike Unicode characters (homoglyph attack)',
      explanation:
        'This link mixes non-Latin lookalike characters (such as Cyrillic or Greek letters) to visually impersonate a trusted domain.',
      evidence: trimmed,
      weight: 38,
      severity: 'critical',
    });
  }

  // Check "@" credential masking trick in raw URL
  const withoutScheme = trimmed.replace(/^https?:\/\//i, '');
  const authorityPart = withoutScheme.split('/')[0] ?? '';
  if (authorityPart.includes('@')) {
    critical = true;
    findings.push({
      id: `url-at-trick-${authorityPart.slice(0, 20)}`,
      category: 'url',
      title: 'Deceptive "@" address-masking trick',
      explanation:
        'Browsers ignore everything before the "@" sign in a URL. Scammers place a trusted bank or brand before "@" while routing you to the malicious host after it.',
      evidence: trimmed,
      weight: 40,
      severity: 'critical',
    });
  }

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    findings.push({
      id: `url-malformed-${trimmed.slice(0, 20)}`,
      category: 'url',
      title: 'Malformed or obfuscated link structure',
      explanation: 'The URL syntax is irregular, which is frequently used to evade automated link filters.',
      evidence: trimmed,
      weight: 16,
      severity: 'medium',
    });
    return { findings, impersonatedBrand, critical };
  }

  const hostname = parsed.hostname.toLowerCase();
  const registrable = getRegistrableDomain(hostname);
  const rootLabel = getDomainLabel(registrable);
  const tld = registrable.split('.').pop() ?? '';
  const subdomains = hostname.slice(0, Math.max(0, hostname.length - registrable.length)).replace(/\.$/, '');
  const fullPathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();

  // 1. Missing HTTPS (only when user explicitly supplied http://)
  if (/^http:\/\//i.test(trimmed)) {
    findings.push({
      id: `url-no-https-${hostname}`,
      category: 'url',
      title: 'Unencrypted HTTP link (missing HTTPS)',
      explanation:
        'This link does not use HTTPS encryption. Legitimate banks, payment portals, and login pages always enforce HTTPS.',
      evidence: trimmed,
      weight: 14,
      severity: 'medium',
    });
  }

  // 2. Punycode domain
  if (hostname.includes('xn--')) {
    critical = true;
    findings.push({
      id: `url-punycode-${hostname}`,
      category: 'url',
      title: 'Punycode (IDN) encoded domain',
      explanation:
        'This domain uses punycode ("xn--") encoding, which attackers often abuse to register visually identical fakes of well-known websites.',
      evidence: hostname,
      weight: 34,
      severity: 'critical',
    });
  }

  // 3. Raw IP address host
  if (isIpHost(hostname)) {
    critical = true;
    findings.push({
      id: `url-ip-host-${hostname}`,
      category: 'url',
      title: 'Direct IP address instead of a domain name',
      explanation:
        'Legitimate companies never ask customers to log in or pay through a raw numeric IP address.',
      evidence: trimmed,
      weight: 36,
      severity: 'critical',
    });
  }

  // 4. URL shortener
  if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(registrable)) {
    findings.push({
      id: `url-shortener-${hostname}`,
      category: 'url',
      title: 'Shortened URL hides real destination',
      explanation:
        'Shortened links conceal the true website address so you cannot verify the domain before clicking.',
      evidence: trimmed,
      weight: 18,
      severity: 'medium',
    });
  }

  // 5. Suspicious TLD
  if (SUSPICIOUS_TLDS.has(tld)) {
    findings.push({
      id: `url-suspicious-tld-${tld}`,
      category: 'url',
      title: `High-abuse top-level domain (.${tld})`,
      explanation:
        `The ".${tld}" domain extension is heavily abused in disposable phishing and fake-offer campaigns.`,
      evidence: registrable,
      weight: 16,
      severity: 'medium',
    });
  }

  // 6. Excessive subdomains
  const subdomainLabels = subdomains ? subdomains.split('.').filter((s) => s !== 'www') : [];
  if (subdomainLabels.length >= 2) {
    findings.push({
      id: `url-deep-subdomains-${hostname}`,
      category: 'url',
      title: 'Excessive nested subdomains',
      explanation:
        'Multiple chained subdomains are often crafted to push the real attacker domain off-screen on mobile phones.',
      evidence: hostname,
      weight: 16,
      severity: 'medium',
    });
  }

  // 7. Brand impersonation: brand in wrong part of domain OR typosquatting / hyphenated lookalike
  for (const brand of KNOWN_BRANDS) {
    const isOfficial = brand.canonicalRoots.some(
      (root) => hostname === root || hostname.endsWith(`.${root}`)
    );
    if (isOfficial) continue;

    // 7a. Brand placed inside subdomain or URL path instead of official root domain
    const brandInSubdomain = brand.aliases.some(
      (alias) => alias.length >= 3 && subdomains.includes(alias)
    );
    const brandInPath = brand.aliases.some(
      (alias) => alias.length >= 4 && fullPathAndQuery.includes(alias)
    );
    if (brandInSubdomain || brandInPath) {
      impersonatedBrand = impersonatedBrand ?? brand.name;
      critical = true;
      findings.push({
        id: `url-brand-misplaced-${brand.aliases[0]}`,
        category: 'url',
        title: `${brand.name} name used on an unofficial domain`,
        explanation: `The link mentions "${brand.name}" in the ${brandInSubdomain ? 'subdomain' : 'path'}, but the actual website owner is "${registrable}", not ${brand.canonicalRoots[0]}.`,
        evidence: trimmed,
        weight: 34,
        severity: 'critical',
      });
      break;
    }

    // 7b. Brand + extra words in registrable root label (e.g., sbi-kyc-update.xyz, hdfcbank-verify.com)
    const brandEmbeddedInRoot = brand.aliases.some(
      (alias) => alias.length >= 3 && rootLabel.includes(alias) && !brand.canonicalRoots.includes(registrable)
    );
    if (brandEmbeddedInRoot) {
      impersonatedBrand = impersonatedBrand ?? brand.name;
      critical = true;
      findings.push({
        id: `url-brand-lookalike-${brand.aliases[0]}`,
        category: 'url',
        title: `Lookalike domain impersonating ${brand.name}`,
        explanation: `"${registrable}" embeds "${brand.name}" inside an unofficial domain name. Official links use ${brand.canonicalRoots[0]}.`,
        evidence: registrable,
        weight: 36,
        severity: 'critical',
      });
      break;
    }

    // 7c. Typosquatting via Levenshtein distance <= 2 on brand aliases (length >= 5) or <= 1 on length 4
    const cleanRootForTypo = rootLabel.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
    const typoHit = brand.aliases.find((alias) => {
      if (alias.length < 4) return false;
      const dist = levenshtein(cleanRootForTypo, alias);
      const maxDist = alias.length >= 6 ? 2 : 1;
      return dist > 0 && dist <= maxDist;
    });
    if (typoHit) {
      impersonatedBrand = impersonatedBrand ?? brand.name;
      critical = true;
      findings.push({
        id: `url-typosquat-${typoHit}`,
        category: 'url',
        title: `Typosquatted lookalike of ${brand.name}`,
        explanation: `"${registrable}" is spelled almost identically to "${typoHit}" (a classic typosquatting trick to fool a quick glance).`,
        evidence: registrable,
        weight: 36,
        severity: 'critical',
      });
      break;
    }
  }

  // 8. Suspicious phishing keywords in domain/path
  const combinedUrl = `${hostname}${fullPathAndQuery}`;
  const matchedKeywords = URL_PHISHING_KEYWORDS.filter((kw) => combinedUrl.includes(kw));
  if (matchedKeywords.length > 0) {
    findings.push({
      id: `url-keywords-${matchedKeywords[0]}`,
      category: 'url',
      title: 'Phishing action keywords inside link',
      explanation: `The link contains high-risk verification or urgency terms (${matchedKeywords.slice(0, 3).join(', ')}), commonly used on credential-harvesting pages.`,
      evidence: trimmed,
      weight: Math.min(24, 12 + matchedKeywords.length * 4),
      severity: matchedKeywords.length >= 2 ? 'high' : 'medium',
    });
  }

  return { findings, impersonatedBrand, critical };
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

const TEXT_RULES: TextRule[] = [
  {
    id: 'text-otp-pin-harvest',
    title: 'Requests OTP, PIN, CVV, or remote-access app',
    explanation:
      'No legitimate bank, courier, or buyer ever asks you to share an OTP, enter your UPI PIN to receive money, or install screen-sharing apps like AnyDesk or TeamViewer.',
    pattern:
      /\b(?:share\s+(?:the\s+|your\s+)?otp|send\s+(?:me\s+)?(?:the\s+)?otp|enter\s+(?:your\s+)?(?:upi\s+)?pin\s+to\s+receive|pin\s+to\s+claim|cvv|atm\s+pin|mpin|anydesk|teamviewer|quicksupport|rustdesk)\b/i,
    weight: 36,
    severity: 'critical',
    scamHint: 'UPI/payment request',
    critical: true,
  },
  {
    id: 'text-upi-collect-trick',
    title: 'UPI collect / "enter PIN to receive money" trap',
    explanation:
      'On UPI, you NEVER need to enter your PIN or scan a QR code to receive money. Entering your PIN authorizes money leaving your account.',
    pattern:
      /\b(?:scan\s+(?:this\s+|the\s+)?qr\s+(?:code\s+)?to\s+receive|accept\s+(?:the\s+)?(?:upi\s+)?collect\s+request\s+to\s+(?:get|receive)|approve\s+(?:payment|request)\s+to\s+receive|enter\s+pin\s+to\s+(?:get|receive|credit))\b/i,
    weight: 38,
    severity: 'critical',
    scamHint: 'UPI/payment request',
    critical: true,
  },
  {
    id: 'text-kyc-suspension',
    title: 'Account suspension / urgent KYC threat',
    explanation:
      'Threatening immediate bank account, SIM, or wallet blocking unless you click a link to "update KYC" or PAN is one of the top banking phishing scripts.',
    pattern:
      /\b(?:kyc\s+(?:expired|pending|suspended|update|verification)|update\s+(?:your\s+)?(?:kyc|pan)|account\s+(?:will\s+be\s+|has\s+been\s+)?(?:blocked|suspended|frozen|deactivated|closed)|sim\s+(?:will\s+be\s+)?(?:blocked|deactivated))\b/i,
    weight: 28,
    severity: 'high',
    scamHint: 'KYC/bank impersonation',
  },
  {
    id: 'text-urgency-deadline',
    title: 'Artificial urgency & countdown pressure',
    explanation:
      'Scammers impose short deadlines ("within 24 hours", "immediately", "today only") to rush you into acting before you verify.',
    pattern:
      /\b(?:urgent|immediately|within\s+(?:2|6|12|24|48)\s+hours?|within\s+\d+\s+minutes?|today\s+only|act\s+now|last\s+(?:warning|chance|notice)|final\s+(?:warning|notice|reminder)|expires?\s+(?:today|tonight|soon))\b/i,
    weight: 16,
    severity: 'medium',
  },
  {
    id: 'text-authority-threat',
    title: 'Legal threat or authority impersonation ("digital arrest")',
    explanation:
      'Police, CBI, Customs, courts, and tax agencies do not conduct arrests over video calls or threaten arrest via SMS/WhatsApp unless you pay immediately.',
    pattern:
      /\b(?:arrest\s+warrant|digital\s+arrest|legal\s+action|police\s+case|fir\s+registered|cbi|narcotics|customs\s+(?:seized|detained|clearance)|money\s+laundering|court\s+summons|trai\s+disconnect)\b/i,
    weight: 30,
    severity: 'critical',
    scamHint: 'impersonation of authority',
    critical: true,
  },
  {
    id: 'text-gift-card-payment',
    title: 'Payment demanded via gift cards or vouchers',
    explanation:
      'Gift cards are untraceable and irreversible. Any demand to pay fees, fines, or verification via Google Play, Apple, Amazon, or Steam cards is a scam.',
    pattern:
      /\b(?:google\s+play\s+(?:gift\s+)?card|apple\s+gift\s+card|itunes\s+card|amazon\s+gift\s+card|steam\s+(?:gift\s+)?card|voucher\s+code|scratch\s+the\s+back)\b/i,
    weight: 34,
    severity: 'critical',
    scamHint: 'tech support',
    critical: true,
  },
  {
    id: 'text-crypto-guaranteed-roi',
    title: 'Guaranteed crypto / investment returns',
    explanation:
      'Promises of guaranteed daily profits, doubled crypto, or "VIP trading signals" are hallmarks of investment and pig-butchering scams.',
    pattern:
      /\b(?:guaranteed\s+(?:profit|return|returns|income)|double\s+your\s+(?:money|crypto|investment)|(?:2x|3x|5x|10x)\s+returns?|daily\s+(?:roi|profit|returns)|usdt\s+(?:deposit|mining|task)|vip\s+(?:trading|signal)\s+group|risk[- ]free\s+(?:profit|trading))\b/i,
    weight: 32,
    severity: 'high',
    scamHint: 'investment/crypto',
  },
  {
    id: 'text-advance-fee-payment',
    title: 'Upfront processing, customs, or registration fee',
    explanation:
      'Asking you to pay a small "processing", "registration", "tax", or "customs release" fee to unlock a prize, job, loan, or parcel is classic advance-fee fraud.',
    pattern:
      /\b(?:processing\s+fee|registration\s+fee|refundable\s+(?:deposit|fee)|customs\s+(?:duty|fee|charge)|clearance\s+fee|security\s+deposit|release\s+fee|activation\s+fee|prepaid\s+task)\b/i,
    weight: 26,
    severity: 'high',
  },
  {
    id: 'text-lottery-prize',
    title: 'Unsolicited lottery, lucky draw, or prize claim',
    explanation:
      'You cannot win a lottery or lucky draw you never entered. Scammers fabricate big cash prizes to collect fees or bank details.',
    pattern:
      /\b(?:congratulations!?\s+you\s+(?:have\s+)?won|lucky\s+draw\s+winner|kbc\s+(?:winner|lottery)|whatsapp\s+lottery|claim\s+your\s+(?:prize|reward|winnings)|won\s+(?:₹|rs\.?|\$|£)?\s?\d[\d,]*\s*(?:lakh|lakhs|crore|million|thousand)?)\b/i,
    weight: 30,
    severity: 'high',
    scamHint: 'lottery/prize',
  },
  {
    id: 'text-fake-job-task',
    title: 'Too-good-to-be-true part-time / task job offer',
    explanation:
      'Unsolicited WhatsApp/Telegram offers paying thousands per day for liking YouTube videos, rating hotels, or completing simple "tasks" are task-scam traps.',
    pattern:
      /\b(?:part[- ]time\s+job|work\s+from\s+home.{0,35}(?:₹|rs\.?|\$)\s?\d{3,}|earn\s+(?:₹|rs\.?|\$)\s?\d[\d,]*\s*(?:per\s+day|daily|weekly)|like\s+(?:and\s+)?subscribe.{0,25}(?:earn|paid)|telegram\s+(?:receptionist|mentor|task)|no\s+experience\s+needed.{0,30}(?:earn|daily))\b/i,
    weight: 28,
    severity: 'high',
    scamHint: 'fake job offer',
  },
  {
    id: 'text-parcel-delivery',
    title: 'Suspicious parcel delivery / address re-confirmation',
    explanation:
      'Fake courier alerts claim a package is held due to an incomplete address or small redelivery fee to steal card details.',
    pattern:
      /\b(?:parcel\s+(?:is\s+)?(?:on\s+hold|detained|suspended|returned)|delivery\s+(?:attempt\s+)?failed.{0,35}(?:update|confirm|fee)|incomplete\s+address.{0,30}(?:link|update)|redelivery\s+fee)\b/i,
    weight: 24,
    severity: 'high',
    scamHint: 'delivery/parcel',
  },
  {
    id: 'text-instant-loan-app',
    title: 'Predatory instant loan / zero-document offer',
    explanation:
      'Unregulated instant loan apps lure borrowers with zero-paperwork approvals and then harvest contacts/photos for extortion.',
    pattern:
      /\b(?:instant\s+loan\s+approved|pre[- ]approved\s+loan.{0,30}(?:download|apk|link)|loan\s+in\s+5\s+minutes|no\s+cibil\s+required)\b/i,
    weight: 22,
    severity: 'medium',
    scamHint: 'loan app',
  },
];

function extractQuotedEvidence(text: string, match: RegExpExecArray): string {
  const start = Math.max(0, match.index - 18);
  const end = Math.min(text.length, match.index + match[0].length + 24);
  const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return snippet.length > 0 ? snippet : match[0];
}

export interface TextHeuristicOutcome {
  findings: HeuristicFinding[];
  suggestedScamType: ScamType;
  impersonatedEntity: string | null;
  critical: boolean;
}

export function analyzeText(text: string): TextHeuristicOutcome {
  const findings: HeuristicFinding[] = [];
  let suggestedScamType: ScamType = 'other';
  let highestScamHintWeight = 0;
  let impersonatedEntity: string | null = null;
  let critical = false;

  if (!text.trim()) {
    return { findings, suggestedScamType, impersonatedEntity, critical };
  }

  for (const rule of TEXT_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    const match = regex.exec(text);
    if (match) {
      if (rule.critical) critical = true;
      if (rule.scamHint && rule.weight > highestScamHintWeight) {
        suggestedScamType = rule.scamHint;
        highestScamHintWeight = rule.weight;
      }
      findings.push({
        id: rule.id,
        category: 'text',
        title: rule.title,
        explanation: rule.explanation,
        evidence: extractQuotedEvidence(text, match),
        weight: rule.weight,
        severity: rule.severity,
      });
    }
  }

  // ALL CAPS shouting check (excluding short acronyms)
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
      explanation: 'Heavy use of ALL CAPS words is a classic social-engineering tactic to trigger panic.',
      evidence: capsWords.slice(0, 4).join(' '),
      weight: 8,
      severity: 'low',
    });
  }

  // Excessive exclamation/question marks
  const punctMatch = /([!?]{3,})/.exec(text);
  if (punctMatch) {
    findings.push({
      id: 'text-excessive-punctuation',
      category: 'text',
      title: 'Sensational punctuation pattern',
      explanation: 'Repeated exclamation or question marks are rare in official bank or corporate alerts.',
      evidence: extractQuotedEvidence(text, punctMatch),
      weight: 6,
      severity: 'low',
    });
  }

  // Generic greeting + threat combination
  const genericGreeting = /\b(dear\s+(?:customer|user|valued\s+member|account\s+holder|beneficiary|sir\/madam))\b/i.exec(text);
  if (genericGreeting && findings.some((f) => f.weight >= 16)) {
    findings.push({
      id: 'text-generic-greeting',
      category: 'text',
      title: 'Impersonal greeting paired with urgent action',
      explanation:
        'Mass phishing messages address you as "Dear Customer" or "Dear User" instead of your real name while demanding urgent account action.',
      evidence: genericGreeting[0],
      weight: 8,
      severity: 'low',
    });
  }

  // Detect mentioned brand for context
  const lower = text.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (brand.aliases.some((alias) => new RegExp(`\\b${alias}\\b`, 'i').test(lower))) {
      impersonatedEntity = brand.name;
      break;
    }
  }

  return { findings, suggestedScamType, impersonatedEntity, critical };
}

function parseHeaderField(raw: string, headerName: string): string | undefined {
  const regex = new RegExp(`^${headerName}:\\s*(.+)$`, 'im');
  const match = regex.exec(raw);
  return match ? match[1].trim() : undefined;
}

function extractEmailDomain(headerValue?: string): string | null {
  if (!headerValue) return null;
  const emailMatch = /([a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,}))/.exec(headerValue);
  return emailMatch ? emailMatch[2].toLowerCase() : null;
}

export interface EmailHeaderOutcome {
  findings: HeuristicFinding[];
  summary: EmailHeaderSummary;
  impersonatedEntity: string | null;
  critical: boolean;
}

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

  const fromDomain = extractEmailDomain(from);
  const replyToDomain = extractEmailDomain(replyTo);
  const returnPathDomain = extractEmailDomain(returnPath);

  const fromRoot = fromDomain ? getRegistrableDomain(fromDomain) : null;
  const replyToRoot = replyToDomain ? getRegistrableDomain(replyToDomain) : null;
  const returnPathRoot = returnPathDomain ? getRegistrableDomain(returnPathDomain) : null;

  let hasMismatch = false;

  if (fromRoot && replyToRoot && fromRoot !== replyToRoot) {
    hasMismatch = true;
    critical = true;
    findings.push({
      id: 'email-replyto-mismatch',
      category: 'email_header',
      title: 'Sender and Reply-To domains do not match',
      explanation: `The email appears to come from "${fromRoot}", but replies are secretly redirected to "${replyToRoot}".`,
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
      explanation: `The visible sender domain ("${fromRoot}") differs from the actual mail envelope Return-Path ("${returnPathRoot}"), a common spoofing indicator.`,
      evidence: `From: ${from} | Return-Path: ${returnPath}`,
      weight: 20,
      severity: 'high',
    });
  }

  // Display name brand spoofing (e.g. "HDFC Bank Alert" <hdfc.verify99@gmail.com>)
  if (from && fromRoot) {
    const displayName = from.split('<')[0]?.toLowerCase() ?? '';
    for (const brand of KNOWN_BRANDS) {
      const displayMentionsBrand = brand.aliases.some((alias) => displayName.includes(alias));
      const isOfficialSender = brand.canonicalRoots.includes(fromRoot);
      if (displayMentionsBrand && !isOfficialSender) {
        impersonatedEntity = brand.name;
        hasMismatch = true;
        critical = true;
        findings.push({
          id: `email-brand-spoof-${brand.aliases[0]}`,
          category: 'email_header',
          title: `Display name impersonates ${brand.name}`,
          explanation: `The sender display name claims to be ${brand.name}, but the actual email address is hosted on "${fromRoot}"${FREE_WEBMAIL_DOMAINS.has(fromRoot) ? ' (a free personal webmail account)' : ''}.`,
          evidence: `From: ${from}`,
          weight: 36,
          severity: 'critical',
        });
        break;
      }
    }
  }

  // SPF / DKIM / DMARC checks
  let spfStatus: EmailHeaderSummary['spfStatus'] = 'unknown';
  if (/spf=fail|\bfail\b/.test(combinedAuth) && combinedAuth.includes('spf')) {
    spfStatus = 'fail';
    critical = true;
    findings.push({
      id: 'email-spf-fail',
      category: 'email_header',
      title: 'SPF email authentication failed',
      explanation: 'SPF failed: the sending server is NOT authorized to send email on behalf of the claimed domain.',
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
      explanation: 'The sending server is not clearly authorized by the domain owner (SPF softfail).',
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
      explanation: 'The email signature failed verification, meaning the message may have been forged or altered in transit.',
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
    summary: {
      from,
      replyTo,
      returnPath,
      subject,
      spfStatus,
      dkimStatus,
      dmarcStatus,
      hasMismatch,
    },
    impersonatedEntity,
    critical,
  };
}

export function runHeuristics(inputType: ScanInputType, content: string): HeuristicReport {
  const allFindings: HeuristicFinding[] = [];
  let extractedUrls: string[] = [];
  let emailHeaderSummary: EmailHeaderSummary | undefined;
  let suggestedScamType: ScamType = inputType === 'url' ? 'phishing' : 'other';
  let impersonatedEntity: string | null = null;
  let criticalTriggered = false;

  const trimmed = content.trim();

  if (inputType === 'url') {
    extractedUrls = trimmed ? [trimmed] : [];
    const urlRes = analyzeUrl(trimmed);
    allFindings.push(...urlRes.findings);
    if (urlRes.impersonatedBrand) impersonatedEntity = urlRes.impersonatedBrand;
    if (urlRes.critical) criticalTriggered = true;
  } else {
    if (inputType === 'email') {
      const headerRes = analyzeEmailHeaders(trimmed);
      allFindings.push(...headerRes.findings);
      emailHeaderSummary = headerRes.summary;
      if (headerRes.impersonatedEntity) impersonatedEntity = headerRes.impersonatedEntity;
      if (headerRes.critical) criticalTriggered = true;
      if (headerRes.findings.length > 0) suggestedScamType = 'phishing';
    }

    const textRes = analyzeText(trimmed);
    allFindings.push(...textRes.findings);
    if (textRes.suggestedScamType !== 'other') {
      suggestedScamType = textRes.suggestedScamType;
    }
    if (!impersonatedEntity && textRes.impersonatedEntity) {
      impersonatedEntity = textRes.impersonatedEntity;
    }
    if (textRes.critical) criticalTriggered = true;

    extractedUrls = extractUrlsFromText(trimmed);
    for (const url of extractedUrls) {
      const urlRes = analyzeUrl(url);
      allFindings.push(...urlRes.findings);
      if (!impersonatedEntity && urlRes.impersonatedBrand) {
        impersonatedEntity = urlRes.impersonatedBrand;
      }
      if (urlRes.critical) criticalTriggered = true;
      if (urlRes.findings.length > 0 && suggestedScamType === 'other') {
        suggestedScamType = inputType === 'text' ? 'smishing' : 'phishing';
      }
    }
  }

  // Deduplicate findings by id
  const uniqueMap = new Map<string, HeuristicFinding>();
  for (const f of allFindings) {
    if (!uniqueMap.has(f.id)) {
      uniqueMap.set(f.id, f);
    }
  }
  const uniqueFindings = Array.from(uniqueMap.values());

  // Diminishing-returns weighted score capped at 100
  const rawSum = uniqueFindings.reduce((acc, f) => acc + f.weight, 0);
  let score = Math.min(100, Math.round(rawSum));
  if (criticalTriggered && score < 62) {
    score = 62;
  }

  return {
    score,
    findings: uniqueFindings,
    extractedUrls,
    emailHeaderSummary,
    suggestedScamType,
    impersonatedEntity,
    criticalTriggered,
  };
}
