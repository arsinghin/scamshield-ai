import type { CountryCode, ReportingInfo } from '../types/index.ts';

/** Country-specific emergency cybercrime helplines and official reporting portals. */
export interface CountryResourceBundle extends ReportingInfo {
  countryName: string;
  secondaryPortalName?: string;
  secondaryPortalUrl?: string;
  emergencyPhoneHref: string;
  bankActionTip: string;
}

/** Verified public cybercrime reporting channels indexed by supported country code. */
export const COUNTRY_RESOURCES: Record<CountryCode, CountryResourceBundle> = {
  IN: {
    country: 'IN',
    countryName: 'India',
    primaryHotline: '1930',
    hotlineLabel: 'National Cybercrime Helpline (24x7)',
    emergencyPhoneHref: 'tel:1930',
    portalName: 'National Cyber Crime Reporting Portal',
    portalUrl: 'https://cybercrime.gov.in',
    secondaryPortalName: 'Chakshu (Sanchar Saathi) — Report Fraud Calls/SMS',
    secondaryPortalUrl: 'https://sancharsaathi.gov.in/sfc/',
    instructions:
      'For financial or UPI fraud, dial 1930 immediately within the Golden Hour to freeze beneficiary accounts, and file a formal complaint with transaction UTR and screenshots at cybercrime.gov.in. Report fraudulent numbers on Sanchar Saathi Chakshu.',
    bankActionTip:
      'Call your bank fraud helpline or use your official banking app to freeze UPI, debit/credit cards, and net banking immediately.',
  },
  US: {
    country: 'US',
    countryName: 'United States',
    primaryHotline: '1-877-382-4357',
    hotlineLabel: 'FTC Consumer Response Center',
    emergencyPhoneHref: 'tel:+18773824357',
    portalName: 'FTC ReportFraud & FBI IC3',
    portalUrl: 'https://reportfraud.ftc.gov',
    secondaryPortalName: 'FBI Internet Crime Complaint Center (IC3)',
    secondaryPortalUrl: 'https://www.ic3.gov',
    instructions:
      'Report online scams to the Federal Trade Commission at ReportFraud.ftc.gov and cyber-enabled financial theft to the FBI at ic3.gov. Forward phishing texts to 7726 (SPAM) and freeze credit with Equifax, Experian, and TransUnion if SSN or ID was shared.',
    bankActionTip:
      'Contact the fraud number printed on the back of your card immediately to dispute unauthorized charges and lock compromised accounts.',
  },
  UK: {
    country: 'UK',
    countryName: 'United Kingdom',
    primaryHotline: '159',
    hotlineLabel: 'Stop Scams UK Bank Hotline (Action Fraud: 0300 123 2040)',
    emergencyPhoneHref: 'tel:159',
    portalName: 'Action Fraud UK',
    portalUrl: 'https://www.actionfraud.police.uk',
    secondaryPortalName: 'NCSC Suspicious Email Reporting',
    secondaryPortalUrl: 'https://www.ncsc.gov.uk/collection/phishing-scams',
    instructions:
      'Dial 159 to reach your UK bank fraud team safely. Report scams to Action Fraud (0300 123 2040 or actionfraud.police.uk; in Scotland call 101). Forward scam texts to 7726 and phishing emails to report@phishing.gov.uk.',
    bankActionTip:
      'Use 159 or your official banking app to freeze your card and ask about Authorized Push Payment (APP) reimbursement protection.',
  },
  GLOBAL: {
    country: 'GLOBAL',
    countryName: 'Other / Global',
    primaryHotline: 'Local Bank Fraud Desk',
    hotlineLabel: 'Use the official number printed on the back of your bank card',
    emergencyPhoneHref: '',
    portalName: 'econsumer.gov (Cross-Border Scam Reporting)',
    portalUrl: 'https://www.econsumer.gov',
    secondaryPortalName: 'APWG Phishing Report',
    secondaryPortalUrl: 'https://apwg.org/reportphishing/',
    instructions:
      'Contact your bank or payment provider immediately using the official number on the back of your card. File a report with your national cybercrime unit or CERT, and log cross-border consumer scams at econsumer.gov.',
    bankActionTip:
      'Freeze cards, revoke active sessions, and save screenshots of all sender details, URLs, and transaction reference IDs.',
  },
};

/** Returns the serializable reporting subset for API payloads and verdicts. */
export function getReportingInfo(country: CountryCode): ReportingInfo {
  const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;
  return {
    country: bundle.country,
    primaryHotline: bundle.primaryHotline,
    hotlineLabel: bundle.hotlineLabel,
    portalName: bundle.portalName,
    portalUrl: bundle.portalUrl,
    instructions: bundle.instructions,
  };
}
