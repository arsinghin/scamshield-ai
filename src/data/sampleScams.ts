import type { ScanInputType } from '../../shared/types.ts';

export interface SampleScam {
  id: string;
  label: string;
  category: string;
  inputType: ScanInputType;
  content: string;
}

export const SAMPLE_SCAMS: SampleScam[] = [
  {
    id: 'bank-kyc-sms',
    label: 'Bank KYC SMS',
    category: 'KYC / Bank',
    inputType: 'text',
    content:
      'URGENT: Dear SBI Customer, your YONO SBI account will be BLOCKED within 24 hours because your PAN KYC has expired! Update immediately at http://sbi-yono-kyc-verify.xyz/pan-update or call +91 98765 43210 to avoid permanent account freeze.',
  },
  {
    id: 'fake-job-offer',
    label: 'Fake Job Offer',
    category: 'Task Scam',
    inputType: 'text',
    content:
      'Hello! We are hiring part-time remote assistants from Amazon & YouTube Marketing. Earn Rs. 3,000 to Rs. 8,000 daily working 30 mins from home by liking videos — no experience needed! Message our Telegram receptionist @hr_bonus_desk and pay a small refundable Rs. 1,000 registration fee for VIP tasks.',
  },
  {
    id: 'parcel-delivery',
    label: 'Parcel Delivery',
    category: 'Courier Phish',
    inputType: 'text',
    content:
      'India Post Alert: Your parcel IN8842190 is on hold at customs due to an incomplete address. Your package will be returned within 12 hours unless you pay a Rs. 45 redelivery customs fee at https://indiapost.track-parcel-hold.top/pay.',
  },
  {
    id: 'lottery-prize',
    label: 'Lottery Prize',
    category: 'Advance Fee',
    inputType: 'text',
    content:
      'CONGRATULATIONS!!! Your mobile number was selected as the KBC WhatsApp Lucky Draw Winner of ₹25,00,000! To claim your prize today only, send your Aadhaar copy and pay ₹4,500 processing fee via UPI or Google Play gift card to Manager Rana Pratap.',
  },
  {
    id: 'upi-collect',
    label: 'UPI Collect Scam',
    category: 'UPI Trap',
    inputType: 'text',
    content:
      'Hi I am Army officer buying your sofa on OLX. I am sending ₹15,000 now via PhonePe army portal. Please scan this QR code and enter your UPI PIN to receive ₹15,000 directly into your bank account immediately.',
  },
  {
    id: 'crypto-investment',
    label: 'Crypto Investment',
    category: 'Investment',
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
