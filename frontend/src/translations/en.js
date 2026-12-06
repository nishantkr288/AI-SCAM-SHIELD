const en = {
  brand: {
    name: 'AI SCAM SHIELD',
    tagline: 'Detect. Explain. Prevent Digital Scams.',
    description:
      'AI Scam Shield helps people understand digital risks through AI-powered analysis and actionable cybersecurity guidance.',
  },
  nav: {
    home: 'Home',
    product: 'Product',
    features: 'Features',
    howItWorks: 'How It Works',
    pricing: 'Pricing',
    safetyCenter: 'Safety Center',
    about: 'About',
    login: 'Log In',
    getProtected: 'Get Protected',
    startFreeTrial: 'Start Free Trial',
    dashboard: 'Dashboard',
    wallet: 'Wallet',
    settings: 'Settings',
    logout: 'Log Out',
    toggleMenu: 'Toggle navigation menu',
  },
  pricing: {
    badge: 'Pay-As-You-Scan Credits',
    title: 'Simple, Transparent Credit Pricing',
    subtitle:
      'One-time credit purchases with no monthly subscriptions. 1 Credit = ₹1, with 18% GST shown separately at checkout.',
  },
  auth: {
    loginTitle: 'Log In to AI Scam Shield',
    loginSubtitle:
      'Access your security dashboard, credit wallet, and AI scam scanners.',
    loginButton: 'Log In',
    registerTitle: 'Create Your Free Account',
    registerSubtitle:
      'Verify your email to claim 10 one-time free trial credits.',
    registerButton: 'Start Free Trial',
    forgotTitle: 'Reset Your Password',
    forgotSubtitle:
      'Enter your registered email address and we will send you a reset link.',
    forgotButton: 'Send Reset Link',
  },
  common: {
    learnMore: 'Learn More',
    comingSoonNote: 'Scanner integration coming in the next development phase.',
    apiStatus: {
      checking: 'Checking API Connection',
      connected: 'Backend Connected',
      disconnected: 'Backend Offline',
    },
    languageLabel: 'Select language',
    backHome: 'Back to Home',
  },
  hero: {
    eyebrow: 'AI-POWERED DIGITAL PROTECTION',
    headlineStart: "Don't Let ",
    headlineHighlight: 'Scammers Outsmart You.',
    subtitle:
      'Your digital world deserves better protection. Detect suspicious messages, phishing websites, fake offers and digital threats with intelligent AI-powered security.',
    primaryCta: 'Start Free Scan',
    secondaryCta: 'Explore Protection',
    trustMicrocopy: 'Smart Analysis • Explainable Results • Digital Safety',
    cards: {
      phishingTitle: 'PHISHING DETECTED',
      phishingDesc: 'Suspicious message identified.',
      urlTitle: 'URL PROTECTION',
      urlDesc: 'Website risk analysis.',
      aiTitle: 'AI SECURITY',
      aiDesc: 'Intelligent threat assessment.',
      illustrativeTag: 'Product Preview',
    },
    shieldFallbackTitle: 'AI Security Shield',
    shieldFallbackSubtitle: 'Interactive Threat Defense Core',
  },
  quickScan: {
    heading: 'Not Sure About a Message? Check It Before You Click.',
    description: 'Paste suspicious content and let AI help you understand the risks.',
    tabs: {
      message: 'Message',
      url: 'Website URL',
      email: 'Email',
    },
    message: {
      label: 'Suspicious Message Content',
      placeholder: 'Paste your suspicious message here...',
      characters: 'characters',
      clear: 'Clear',
      submit: 'Analyze Message',
      errorEmpty: 'Please paste a message before running an analysis.',
      errorTooShort: 'Please enter at least 10 characters for meaningful analysis.',
    },
    url: {
      label: 'Website URL to Inspect',
      placeholder: 'https://example.com',
      submit: 'Scan Website',
      errorEmpty: 'Please enter a website URL to inspect.',
      errorInvalid: 'Please enter a valid URL starting with http:// or https://.',
    },
    email: {
      subjectLabel: 'Email Subject',
      subjectPlaceholder: 'e.g. Urgent: Verify your account immediately',
      senderLabel: 'Sender Address',
      senderPlaceholder: 'e.g. support@example-alerts.com',
      bodyLabel: 'Email Content',
      bodyPlaceholder: 'Paste the email body or suspicious request here...',
      submit: 'Analyze Email',
      errorEmpty: 'Please provide the email content and a valid sender or subject.',
      errorSender: 'Please enter a valid sender email address.',
    },
    analyzing: 'Analyzing with AI...',
    phaseNoticeTitle: 'Scanner Preview Ready',
    phaseNoticeBody:
      'URL scanner integration is scheduled for a future development phase. Message and Email scanning are live above.',
    result: {
      riskScoreLabel: 'Risk Score',
      inconclusiveLabel: 'Inconclusive',
      categoryLabel: 'Detected Pattern',
      explanationTitle: 'AI & Rule Analysis',
      indicatorsTitle: 'Observed Indicators',
      noIndicators: 'No specific scam indicators were flagged.',
      recommendationsTitle: 'Recommended Actions',
      limitationsTitle: 'Evidence Limitations',
      levels: {
        LOW: 'LOW RISK',
        MEDIUM: 'MEDIUM RISK',
        HIGH: 'HIGH RISK',
        CRITICAL: 'CRITICAL RISK',
        UNKNOWN: 'INCONCLUSIVE',
      },
    },
  },
  features: {
    eyebrow: 'CAPABILITIES',
    heading: 'Everything You Need to Stay One Step Ahead.',
    subtitle: 'Powerful AI-driven security tools designed to make digital safety simple.',
    items: [
      {
        id: 'message-detector',
        title: 'Message Scam Detector',
        description:
          'Analyze SMS, WhatsApp and other messages to identify suspicious language, impersonation and social engineering.',
        tag: 'Text & Chat',
      },
      {
        id: 'url-scanner',
        title: 'Website URL Scanner',
        description:
          'Inspect suspicious URLs and identify known phishing and malicious website indicators.',
        tag: 'Web Links',
      },
      {
        id: 'email-analyzer',
        title: 'Email Threat Analyzer',
        description:
          'Analyze suspicious emails, sender information, unusual requests and phishing patterns.',
        tag: 'Inbox Safety',
      },
      {
        id: 'screenshot-detection',
        title: 'Screenshot Scam Detection',
        description:
          'Upload screenshots of suspicious messages, offers and notifications for AI-powered analysis.',
        tag: 'Visual Scan',
      },
      {
        id: 'ai-assistant',
        title: 'AI Safety Assistant',
        description:
          'Get simple, actionable digital safety guidance with an intelligent AI assistant.',
        tag: 'Guided Help',
      },
      {
        id: 'threat-reports',
        title: 'Detailed Threat Reports',
        description:
          'Understand risk scores, suspicious indicators, supporting evidence and recommended actions.',
        tag: 'Explainable AI',
      },
    ],
  },
  howItWorks: {
    eyebrow: 'WORKFLOW',
    heading: 'Your Digital Safety in Four Simple Steps.',
    subtitle: 'From suspicious content to clear, actionable guidance in moments.',
    steps: [
      {
        number: '01',
        title: 'Submit Content',
        description:
          'Paste a suspicious message, enter a URL, provide an email or upload a screenshot.',
      },
      {
        number: '02',
        title: 'AI Analysis',
        description:
          'AI and security checks inspect the available content and identify suspicious indicators.',
      },
      {
        number: '03',
        title: 'Understand the Risk',
        description: 'Review the risk assessment, evidence and explanation.',
      },
      {
        number: '04',
        title: 'Take Action',
        description: 'Follow practical recommendations to stay safe.',
      },
    ],
  },
  scamAwareness: {
    eyebrow: 'SAFETY CENTER',
    heading: 'Know the Threat. Avoid the Trap.',
    subtitle:
      'Recognizing common scam patterns is your strongest first line of defense.',
    warningLabel: 'Warning Sign:',
    items: [
      {
        id: 'upi',
        title: 'UPI Payment Fraud',
        explanation:
          'Scammers send fake payment collect requests or QR codes claiming you will receive money after entering your PIN.',
        warningSign: 'Entering a UPI PIN is only required to send money, never to receive it.',
      },
      {
        id: 'otp',
        title: 'OTP Scams',
        explanation:
          'Impersonators posing as bank staff or delivery agents pressure you to share one-time passwords to verify or cancel a transaction.',
        warningSign: 'Legitimate banks and services never ask for your OTP over call or chat.',
      },
      {
        id: 'jobs',
        title: 'Fake Job Offers',
        explanation:
          'Fraudulent recruiters promise high pay for simple tasks and demand registration fees, deposits, or sensitive identity documents.',
        warningSign: 'Requests for upfront payment or unverified messaging-app interviews.',
      },
      {
        id: 'phishing',
        title: 'Phishing Websites',
        explanation:
          'Lookalike websites mimic trusted banks, portals, or courier pages to capture your login credentials and card details.',
        warningSign: 'Misspelled domain names, urgent countdowns, or unexpected login prompts.',
      },
      {
        id: 'investment',
        title: 'Investment Fraud',
        explanation:
          'Schemes promising guaranteed high returns in crypto or trading groups often block withdrawals once larger sums are deposited.',
        warningSign: 'Promises of guaranteed daily profits with zero risk.',
      },
      {
        id: 'lottery',
        title: 'Lottery Scams',
        explanation:
          'Unsolicited messages claim you won a prize or lucky draw and ask for processing taxes or bank details to claim it.',
        warningSign: 'Winning a contest you never entered that requires a fee to unlock.',
      },
    ],
  },
  trust: {
    eyebrow: 'PRINCIPLES',
    heading: 'Your Safety Comes First.',
    subtitle:
      'Built around clarity, responsible AI, and respect for your privacy.',
    items: [
      {
        title: 'Explainable AI',
        description:
          'Every assessment is designed to highlight specific warning indicators and plain-language reasoning rather than opaque scores.',
      },
      {
        title: 'Threat Intelligence',
        description:
          'Combines linguistic pattern inspection with structured URL and sender checks to help surface known scam tactics.',
      },
      {
        title: 'Privacy-Conscious Design',
        description:
          'Designed to minimize unnecessary data exposure so you can check suspicious content with confidence.',
      },
      {
        title: 'Actionable Safety Guidance',
        description:
          'Provides clear, practical next steps—such as verifying through official channels—so you know how to respond safely.',
      },
    ],
  },
  cta: {
    heading: 'Think Before You Click. Stay One Step Ahead.',
    description:
      'Make smarter digital decisions with AI-powered scam awareness and threat analysis.',
    button: 'Start Protecting Yourself',
  },
  footer: {
    product: 'Product',
    resources: 'Resources',
    company: 'Company',
    legal: 'Legal',
    links: {
      home: 'Home',
      features: 'Features',
      howItWorks: 'How It Works',
      scamAwareness: 'Scam Awareness',
      safetyCenter: 'Safety Center',
      about: 'About',
      contact: 'Contact',
      privacy: 'Privacy Policy',
      terms: 'Terms and Conditions',
    },
    copyright: 'AI Scam Shield. All rights reserved.',
  },
  pages: {
    features: {
      badge: 'Platform Capabilities',
      title: 'Intelligent Tools for Everyday Digital Safety',
      subtitle:
        'Explore how AI Scam Shield inspects messages, links, emails, and screenshots to help you spot manipulation before it causes harm.',
    },
    howItWorks: {
      badge: 'Detection Process',
      title: 'How AI Scam Shield Protects Your Decisions',
      subtitle:
        'A transparent four-step workflow designed to turn confusing, urgent messages into clear safety insights.',
    },
    safetyCenter: {
      badge: 'Safety Center & Scam Awareness',
      title: 'Learn How Digital Scams Operate',
      subtitle:
        'Stay informed about common online fraud techniques, red flags to watch for, and practical steps to protect yourself and your family.',
    },
    about: {
      badge: 'About AI Scam Shield',
      title: 'Making Cybersecurity Understandable for Everyone',
      subtitle:
        'AI Scam Shield is built to bridge the gap between complex threat signals and everyday digital decisions.',
      missionTitle: 'Our Mission',
      missionBody:
        'Online scams rely on urgency, impersonation, and confusion. Our mission is to give individuals an accessible, explainable way to pause, inspect suspicious content, and make safer choices.',
      principlesTitle: 'How We Approach Protection',
      principlesBody:
        'Rather than making exaggerated promises, we focus on clear explanations, practical verification habits, and responsible AI assistance.',
    },
    contact: {
      badge: 'Contact Us',
      title: 'Get in Touch with AI Scam Shield',
      subtitle:
        'Have feedback, partnership questions, or safety suggestions? Reach out using the form below.',
      nameLabel: 'Full Name',
      namePlaceholder: 'Enter your name',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'How can we help?',
      messageLabel: 'Message',
      messagePlaceholder: 'Write your message here...',
      submit: 'Preview Submission',
      notice:
        'Note: Contact form email delivery is not connected to a backend endpoint in this phase. No email is transmitted.',
      submittedTitle: 'Form Validated Locally',
      submittedBody:
        'Thank you for testing the contact form. Backend message delivery will be configured in a future release.',
    },
    privacy: {
      badge: 'Legal',
      title: 'Privacy Policy',
      subtitle: 'How AI Scam Shield approaches user privacy and data handling.',
    },
    terms: {
      badge: 'Legal',
      title: 'Terms and Conditions',
      subtitle: 'Guidelines for using AI Scam Shield responsibly.',
    },
    reserved: {
      badge: 'Upcoming Phase',
      title: 'Feature Scheduled for Next Phase',
      subtitle:
        'This application route is reserved for upcoming authenticated and AI scanner features in Phase 3+.',
    },
  },
};

export default en;
