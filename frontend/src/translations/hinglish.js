import en from './en';

const hinglish = {
  ...en,
  brand: {
    ...en.brand,
    tagline: 'Digital Scams ko Pehchano, Samjho aur Roko.',
    description:
      'AI Scam Shield AI-based analysis aur practical cybersecurity guidance ke zariye logon ko digital risks samajhne mein madad karta hai.',
  },
  nav: {
    ...en.nav,
    home: 'Home',
    features: 'Features',
    howItWorks: 'Kaise Kaam Karta Hai',
    pricing: 'Pricing',
    safetyCenter: 'Safety Center',
    about: 'About',
    login: 'Log In',
    startFreeTrial: 'Free Trial Shuru Karein',
    dashboard: 'Dashboard',
    wallet: 'Wallet',
    settings: 'Settings',
    logout: 'Log Out',
  },
  hero: {
    ...en.hero,
    eyebrow: 'AI-POWERED DIGITAL SURAKSHA',
    headlineStart: 'Scammers ko ',
    headlineHighlight: 'Khud se Aage Mat Nikalne Do.',
    subtitle:
      'Suspicious messages, phishing websites, fake offers aur digital threats ko smart AI security ke saath turant check karein.',
    primaryCta: 'Free Scan Shuru Karein',
    secondaryCta: 'Features Dekhein',
  },
  quickScan: {
    ...en.quickScan,
    heading: 'Kisi Message par Shaq Hai? Click Karne se Pehle Check Karein.',
    description: 'Suspicious content paste karein aur AI se risk samjhein.',
    analyzing: 'AI se analyze ho raha hai...',
    result: {
      ...en.quickScan.result,
      riskScoreLabel: 'Risk Score',
      inconclusiveLabel: 'Inconclusive',
      categoryLabel: 'Detected Pattern',
      explanationTitle: 'AI aur Rule Analysis',
      indicatorsTitle: 'Paye Gaye Sanket',
      noIndicators: 'Koi khaas scam indicator nahi mila.',
      recommendationsTitle: 'Suraksha ke Sujhav',
      limitationsTitle: 'Analysis ki Seemayein',
      levels: {
        LOW: 'LOW RISK',
        MEDIUM: 'MEDIUM RISK',
        HIGH: 'HIGH RISK',
        CRITICAL: 'CRITICAL RISK',
        UNKNOWN: 'INCONCLUSIVE',
      },
    },
  },
};

export default hinglish;
