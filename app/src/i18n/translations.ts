import type { Language, QualityIssueCode, ReferralStatus } from '../types/screening';

export interface Translations {
  appName: string;
  appSubtitle: string;
  sidebarDisclaimer: string;
  demoChip: string;
  nav: {
    dashboard: string;
    screen: string;
    referrals: string;
    history: string;
    settings: string;
  };
  status: {
    offline: string;
    offlineReady: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    startScreening: string;
    totalScreened: string;
    highRiskCases: string;
    recentActivity: string;
    viewAll: string;
    emptyTitle: string;
    emptyBody: string;
    disclaimerBanner: string;
  };
  details: {
    title: string;
    steps: [string, string, string];
    nameLabel: string;
    namePlaceholder: string;
    ageLabel: string;
    agePlaceholder: string;
    months: string;
    years: string;
    ageOutOfRangeTitle: string;
    ageOutOfRangeBody: string;
    villageLabel: string;
    villagePlaceholder: string;
    consentLabel: string;
    continueBtn: string;
    errors: {
      nameRequired: string;
      ageRequired: string;
      ageInvalid: string;
      consentRequired: string;
    };
  };
  capture: {
    title: string;
    backBtn: string;
    guideInstruction: string;
    openCameraBtn: string;
    captureBtn: string;
    retakeBtn: string;
    analyzeBtn: string;
    uploadBtn: string;
    noDetailsTitle: string;
    noDetailsBody: string;
    goToDetails: string;
    cameraDeniedTitle: string;
    cameraDeniedBody: string;
    cameraUnavailableTitle: string;
    cameraUnavailableBody: string;
    retryCameraBtn: string;
    analyzingTitle: string;
    analysisSteps: [string, string, string];
    qualityPassed: string;
    qualityFailedTitle: string;
    qualityIssues: Record<QualityIssueCode, string>;
    playRetakeAudio: string;
    fileReadError: string;
  };
  result: {
    title: string;
    riskLowLabel: string;
    riskHigherLabel: string;
    scoreRingLabel: string;
    thresholdLabel: string;
    erythemaLabel: string;
    matchesTitle: string;
    matchesSub: string;
    similarityLabel: string;
    sourceReference: string;
    sourceSaved: string;
    nextStepTitle: string;
    screeningOnlyNotice: string;
    lowRiskAdvice: string;
    higherRiskAdvice: string;
    audioBtnLow: string;
    audioBtnHigher: string;
    audioPlaying: string;
    audioError: string;
    saveBtn: string;
    savedBtn: string;
    saveError: string;
    nextPersonBtn: string;
    capturedPhotoAlt: string;
    noResultTitle: string;
    noResultBody: string;
    startNewBtn: string;
  };
  referrals: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    exportCsv: string;
    emptyTitle: string;
    emptyBody: string;
    startScreeningBtn: string;
    storageErrorTitle: string;
    riskLabels: {
      low: string;
      higher: string;
    };
    statusLabels: Record<ReferralStatus, string>;
    ageMonthsSuffix: string;
    ageYearsSuffix: string;
    scorePrefix: string;
    deleteBtn: string;
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterHigher: string;
    filterLow: string;
    emptyTitle: string;
    emptyBody: string;
  };
  settings: {
    title: string;
    languageTitle: string;
    languageSub: string;
    offlineTitle: string;
    offlineNotReady: string;
    dataTitle: string;
    clearAllBtn: string;
    confirmClearTitle: string;
    confirmClearBody: string;
    confirmYes: string;
    cancel: string;
    aboutTitle: string;
    howBody: string;
    limitsTitle: string;
    limitsList: string[];
    metricsTitle: string;
    metricsMockNotice: string;
    configErrorNotice: string;
    metricsFields: {
      dataset: string;
      split: string;
      sensitivity: string;
      specificity: string;
      auc: string;
      accuracy: string;
      confusionMatrix: string;
    };
    deviceDataLine: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'NetraScreen',
    appSubtitle: 'ASHA Screening Aid',
    sidebarDisclaimer:
      'Preliminary screening tool only — not a medical diagnosis. Confirm with a blood test.',
    demoChip: 'Estimated result • not a diagnosis',
    nav: {
      dashboard: 'Dashboard',
      screen: 'Screen',
      referrals: 'Referrals',
      history: 'History',
      settings: 'Settings',
    },
    status: {
      offline: 'Offline',
      offlineReady: 'Offline ready',
    },
    dashboard: {
      title: 'Anemia Screening Dashboard',
      subtitle: 'Quick lower-eyelid screening for ASHA field visits.',
      startScreening: 'Start Screening',
      totalScreened: 'Total Screened',
      highRiskCases: 'High-Risk Cases',
      recentActivity: 'Recent Activity',
      viewAll: 'View history',
      emptyTitle: 'No screenings recorded yet',
      emptyBody: 'Start a screening to record patient checks on this device.',
      disclaimerBanner:
        'NetraScreen is a preliminary screening tool, not a medical diagnosis. Always confirm with a blood test.',
    },
    details: {
      title: 'Patient Registration',
      steps: ['Registration', 'Screening', 'Results'],
      nameLabel: 'Patient Name or ID *',
      namePlaceholder: 'e.g., Asha-104 or Child Name',
      ageLabel: 'Age *',
      agePlaceholder: 'Enter age',
      months: 'Months',
      years: 'Years',
      ageOutOfRangeTitle: 'Outside model age range (6–59 months)',
      ageOutOfRangeBody:
        'Trained on children aged 6–59 months. Results outside this range may be less reliable.',
      villageLabel: 'Village / Ward (optional)',
      villagePlaceholder: 'e.g., Rampur',
      consentLabel:
        'Verbal consent obtained; explained this is a preliminary screening tool, not a medical diagnosis.',
      continueBtn: 'Open Camera',
      errors: {
        nameRequired: 'Please enter a name or ID.',
        ageRequired: 'Please enter a valid age.',
        ageInvalid: 'Age must be between 1 month and 120 years.',
        consentRequired: 'Please confirm consent before continuing.',
      },
    },
    capture: {
      title: 'AI Screening',
      backBtn: 'Back',
      guideInstruction: 'Align inner lower eyelid inside the guide',
      openCameraBtn: 'Open Camera',
      captureBtn: 'Capture Photo',
      retakeBtn: 'Retake Photo',
      analyzeBtn: 'Analyze Photo',
      uploadBtn: 'Upload Photo',
      noDetailsTitle: 'Patient registration required',
      noDetailsBody: 'Enter patient details and consent before screening.',
      goToDetails: 'Go to Registration',
      cameraDeniedTitle: 'Camera permission needed',
      cameraDeniedBody:
        'Allow camera access in browser settings, or upload a photo.',
      cameraUnavailableTitle: 'Camera unavailable',
      cameraUnavailableBody:
        'No working rear camera detected. You can upload a photo instead.',
      retryCameraBtn: 'Open Camera',
      analyzingTitle: 'Analyzing Eyelid Image',
      analysisSteps: [
        'Verifying photo quality & framing',
        'Extracting MobileNetV3 ONNX features',
        'Comparing reference database & pallor',
      ],
      qualityPassed: 'Photo quality looks clear.',
      qualityFailedTitle: 'Photo quality check failed',
      qualityIssues: {
        blurry: 'Photo is blurry. Hold steady and focus on the inner eyelid.',
        too_dark: 'Photo is too dark. Move to brighter natural daylight.',
        too_bright: 'Photo has glare or overexposure. Avoid direct flash.',
        insufficient_tissue:
          'Not enough pink/red inner eyelid tissue visible in the frame.',
      },
      playRetakeAudio: 'Play Hindi guidance',
      fileReadError: 'Could not read the selected image file.',
    },
    result: {
      title: 'Screening Result',
      riskLowLabel: 'Low Risk',
      riskHigherLabel: 'High Risk',
      scoreRingLabel: 'Model score',
      thresholdLabel: 'Threshold',
      erythemaLabel: 'Pallor index',
      matchesTitle: 'Closest database matches',
      matchesSub: 'Compared via MobileNetV3-Small ONNX against 202 reference images & saved records.',
      similarityLabel: 'match',
      sourceReference: 'Reference DB',
      sourceSaved: 'Existing DB',
      nextStepTitle: 'Recommended Action',
      screeningOnlyNotice:
        'NetraScreen is a preliminary screening tool — estimated result only, not a medical diagnosis. Confirm with a blood test.',
      lowRiskAdvice:
        'Visual pallor appears low. Advise seeing a doctor if fatigue, weakness, or other symptoms exist.',
      higherRiskAdvice:
        'Signs of pallor detected. Prioritize referral for a confirmatory hemoglobin blood test.',
      audioBtnLow: 'Play Hindi Voice Guidance',
      audioBtnHigher: 'Play Hindi Voice Guidance',
      audioPlaying: 'Playing Hindi audio…',
      audioError: 'Could not play audio clip on this device.',
      saveBtn: 'Save Record',
      savedBtn: 'Record Saved',
      saveError: 'Could not save record to device storage.',
      nextPersonBtn: 'New Screening',
      capturedPhotoAlt: 'Cropped inner lower eyelid photo',
      noResultTitle: 'No screening result yet',
      noResultBody: 'Register a patient and capture an eyelid photo first.',
      startNewBtn: 'Start Screening',
    },
    referrals: {
      title: 'Referral List',
      subtitle: 'Prioritized High-Risk cases first for confirmatory blood tests.',
      searchPlaceholder: 'Search name, ID, or village…',
      filterAll: 'All',
      exportCsv: 'Export CSV',
      emptyTitle: 'No referrals pending',
      emptyBody: 'Saved screenings will appear here sorted by priority.',
      startScreeningBtn: 'Start Screening',
      storageErrorTitle: 'Device storage error',
      riskLabels: {
        low: 'Low Risk',
        higher: 'High Risk',
      },
      statusLabels: {
        Pending: 'Pending',
        Referred: 'Referred',
        Tested: 'Tested',
      },
      ageMonthsSuffix: 'mo',
      ageYearsSuffix: 'yr',
      scorePrefix: 'Score',
      deleteBtn: 'Delete',
    },
    history: {
      title: 'Patient History',
      subtitle: 'All screening records stored locally on this device.',
      searchPlaceholder: 'Search patient name, ID, or village…',
      filterAll: 'All',
      filterHigher: 'High Risk',
      filterLow: 'Low Risk',
      emptyTitle: 'No patient history yet',
      emptyBody: 'Completed and saved screenings will appear here chronologically.',
    },
    settings: {
      title: 'Settings & Info',
      languageTitle: 'Language / भाषा',
      languageSub: 'Choose display language for ASHA workers.',
      offlineTitle: 'Offline Status',
      offlineNotReady: 'Caching offline assets…',
      dataTitle: 'Device Data',
      clearAllBtn: 'Clear all saved records',
      confirmClearTitle: 'Clear all saved records?',
      confirmClearBody: 'This permanently deletes every screening stored on this device.',
      confirmYes: 'Delete All',
      cancel: 'Cancel',
      aboutTitle: 'About NetraScreen',
      howBody:
        'NetraScreen evaluates a cropped lower-eyelid photo on-device using MobileNetV3-Small ONNX embeddings, 202 clinical reference images, and your saved screening records.',
      limitsTitle: 'Clinical Limitations',
      limitsList: [
        'Preliminary screening tool only — not a medical diagnosis and never replaces a blood test.',
        'Reference images lack full clinical Indian validation; trained CP-AnemiC model requires data/raw/ labels.',
        'Lighting, glare, camera white balance, or eye redness can affect visual pallor.',
        'Does not estimate or display hemoglobin values.',
      ],
      metricsTitle: 'Model Status & Metrics',
      metricsMockNotice:
        'Active: MobileNetV3-Small ONNX visual similarity + pallor estimation across 202 reference photos and local records.',
      configErrorNotice:
        'Supervised model configuration could not be loaded.',
      metricsFields: {
        dataset: 'Dataset',
        split: 'Split',
        sensitivity: 'Sensitivity',
        specificity: 'Specificity',
        auc: 'ROC AUC',
        accuracy: 'Accuracy',
        confusionMatrix: 'Confusion matrix (TN / FP / FN / TP)',
      },
      deviceDataLine: 'All photos and records stay on this device.',
    },
  },
  hi: {
    appName: 'नेत्रस्क्रीन',
    appSubtitle: 'आशा जाँच सहायता',
    sidebarDisclaimer:
      'यह केवल प्रारंभिक जाँच उपकरण है, चिकित्सा निदान नहीं। खून की जाँच से पुष्टि करें।',
    demoChip: 'अनुमानित परिणाम • निदान नहीं',
    nav: {
      dashboard: 'डैशबोर्ड',
      screen: 'जाँच',
      referrals: 'रेफरल',
      history: 'इतिहास',
      settings: 'सेटिंग्स',
    },
    status: {
      offline: 'ऑफ़लाइन',
      offlineReady: 'ऑफ़लाइन तैयार',
    },
    dashboard: {
      title: 'एनीमिया जाँच डैशबोर्ड',
      subtitle: 'आशा कार्यकर्ताओं के लिए निचली पलक से त्वरित जाँच।',
      startScreening: 'जाँच शुरू करें',
      totalScreened: 'कुल जाँच',
      highRiskCases: 'अधिक जोखिम मामले',
      recentActivity: 'हाल की गतिविधियाँ',
      viewAll: 'इतिहास देखें',
      emptyTitle: 'अभी कोई जाँच दर्ज नहीं है',
      emptyBody: 'इस डिवाइस पर रिकॉर्ड सहेजने के लिए नई जाँच शुरू करें।',
      disclaimerBanner:
        'नेत्रस्क्रीन केवल प्रारंभिक जाँच उपकरण है, चिकित्सा निदान नहीं। कृपया खून की जाँच से पुष्टि करें।',
    },
    details: {
      title: 'रोगी पंजीकरण',
      steps: ['पंजीकरण', 'जाँच', 'परिणाम'],
      nameLabel: 'नाम या आईडी *',
      namePlaceholder: 'जैसे: आशा-104 या बच्चे का नाम',
      ageLabel: 'उम्र *',
      agePlaceholder: 'उम्र लिखें',
      months: 'महीने',
      years: 'साल',
      ageOutOfRangeTitle: 'मॉडल उम्र सीमा (6–59 महीने) से बाहर',
      ageOutOfRangeBody:
        'यह मॉडल 6–59 महीने के बच्चों पर प्रशिक्षित है। इस सीमा के बाहर परिणाम कम सटीक हो सकते हैं।',
      villageLabel: 'गाँव / वार्ड (वैकल्पिक)',
      villagePlaceholder: 'जैसे: रामपुर',
      consentLabel:
        'मौखिक सहमति ली गई; बताया कि यह केवल प्रारंभिक जाँच है, निदान नहीं।',
      continueBtn: 'कैमरा खोलें',
      errors: {
        nameRequired: 'कृपया नाम या आईडी लिखें।',
        ageRequired: 'कृपया सही उम्र लिखें।',
        ageInvalid: 'उम्र 1 महीने से 120 साल के बीच होनी चाहिए।',
        consentRequired: 'आगे बढ़ने से पहले सहमति की पुष्टि करें।',
      },
    },
    capture: {
      title: 'एआई जाँच',
      backBtn: 'वापस',
      guideInstruction: 'निचली पलक के अंदरूनी हिस्से को फ्रेम में रखें',
      openCameraBtn: 'कैमरा खोलें',
      captureBtn: 'फ़ोटो लें',
      retakeBtn: 'दोबारा लें',
      analyzeBtn: 'फ़ोटो जाँचें',
      uploadBtn: 'फ़ोटो अपलोड करें',
      noDetailsTitle: 'पहले रोगी पंजीकरण करें',
      noDetailsBody: 'जाँच से पहले रोगी की जानकारी और सहमति दर्ज करें।',
      goToDetails: 'पंजीकरण पर जाएँ',
      cameraDeniedTitle: 'कैमरा अनुमति आवश्यक है',
      cameraDeniedBody:
        'ब्राउज़र सेटिंग में कैमरा अनुमति दें, या फ़ोटो अपलोड करें।',
      cameraUnavailableTitle: 'कैमरा उपलब्ध नहीं है',
      cameraUnavailableBody:
        'इस डिवाइस में कैमरा उपलब्ध नहीं मिला। आप फ़ोटो अपलोड कर सकते हैं।',
      retryCameraBtn: 'कैमरा खोलें',
      analyzingTitle: 'पलक की फ़ोटो का विश्लेषण',
      analysisSteps: [
        'फ़ोटो की गुणवत्ता और फ्रेम जाँच',
        'MobileNetV3 ONNX फीचर निकालना',
        'संदर्भ डेटाबेस और पीलापन तुलना',
      ],
      qualityPassed: 'फ़ोटो साफ़ है।',
      qualityFailedTitle: 'फ़ोटो गुणवत्ता जाँच विफल',
      qualityIssues: {
        blurry: 'फ़ोटो धुँधली है। फ़ोन स्थिर रखें और पलक पर फ़ोकस करें।',
        too_dark: 'फ़ोटो बहुत अंधेरी है। दिन की साफ़ रोशनी में जाएँ।',
        too_bright: 'फ़ोटो में तेज चमक है। सीधी फ्लैश से बचें।',
        insufficient_tissue:
          'फ्रेम में पर्याप्त गुलाबी/लाल अंदरूनी पलक दिखाई नहीं दे रही है।',
      },
      playRetakeAudio: 'हिंदी मार्गदर्शन सुनें',
      fileReadError: 'चुनी गई फ़ोटो फ़ाइल पढ़ी नहीं जा सकी।',
    },
    result: {
      title: 'जाँच परिणाम',
      riskLowLabel: 'कम जोखिम',
      riskHigherLabel: 'अधिक जोखिम',
      scoreRingLabel: 'मॉडल स्कोर',
      thresholdLabel: 'सीमा',
      erythemaLabel: 'लालिमा सूचकांक',
      matchesTitle: 'डेटाबेस से सबसे करीबी मिलान',
      matchesSub: 'MobileNetV3-Small ONNX द्वारा 202 संदर्भ फ़ोटो और सहेजे गए रिकॉर्ड से तुलना।',
      similarityLabel: 'मिलान',
      sourceReference: 'संदर्भ डेटाबेस',
      sourceSaved: 'मौजूदा डेटाबेस',
      nextStepTitle: 'सुझाव और अगला कदम',
      screeningOnlyNotice:
        'नेत्रस्क्रीन केवल प्रारंभिक जाँच उपकरण है — यह अनुमानित परिणाम है, चिकित्सा निदान नहीं। कृपया खून की जाँच से पुष्टि करें।',
      lowRiskAdvice:
        'पीलापन कम दिख रहा है। कमजोरी, थकान या अन्य तकलीफ़ हो तो डॉक्टर से मिलें।',
      higherRiskAdvice:
        'खून की कमी के संकेत हो सकते हैं। कृपया हीमोग्लोबिन जाँच के लिए प्राथमिकता से रेफर करें।',
      audioBtnLow: 'हिंदी आवाज़ में सलाह सुनें',
      audioBtnHigher: 'हिंदी आवाज़ में सलाह सुनें',
      audioPlaying: 'हिंदी ऑडियो चल रहा है…',
      audioError: 'इस डिवाइस पर ऑडियो नहीं चल सका।',
      saveBtn: 'रिकॉर्ड सहेजें',
      savedBtn: 'रिकॉर्ड सहेजा गया',
      saveError: 'डिवाइस स्टोरेज में रिकॉर्ड सहेजा नहीं जा सका।',
      nextPersonBtn: 'नई जाँच',
      capturedPhotoAlt: 'निचली पलक की क्रॉप की गई फ़ोटो',
      noResultTitle: 'अभी कोई परिणाम नहीं है',
      noResultBody: 'पहले रोगी पंजीकरण करें और फ़ोटो लें।',
      startNewBtn: 'जाँच शुरू करें',
    },
    referrals: {
      title: 'रेफरल सूची',
      subtitle: 'खून की जाँच के लिए अधिक जोखिम वाले मामले सबसे ऊपर।',
      searchPlaceholder: 'नाम, आईडी या गाँव खोजें…',
      filterAll: 'सभी',
      exportCsv: 'CSV निकालें',
      emptyTitle: 'कोई रेफरल लंबित नहीं है',
      emptyBody: 'सहेजे गए रिकॉर्ड प्राथमिकता के अनुसार यहाँ दिखेंगे।',
      startScreeningBtn: 'जाँच शुरू करें',
      storageErrorTitle: 'डिवाइस स्टोरेज त्रुटि',
      riskLabels: {
        low: 'कम जोखिम',
        higher: 'अधिक जोखिम',
      },
      statusLabels: {
        Pending: 'लंबित',
        Referred: 'रेफर किया',
        Tested: 'जाँच हुई',
      },
      ageMonthsSuffix: 'माह',
      ageYearsSuffix: 'वर्ष',
      scorePrefix: 'स्कोर',
      deleteBtn: 'हटाएँ',
    },
    history: {
      title: 'रोगी इतिहास',
      subtitle: 'इस डिवाइस पर सहेजे गए सभी जाँच रिकॉर्ड।',
      searchPlaceholder: 'रोगी का नाम, आईडी या गाँव खोजें…',
      filterAll: 'सभी',
      filterHigher: 'अधिक जोखिम',
      filterLow: 'कम जोखिम',
      emptyTitle: 'अभी कोई इतिहास नहीं है',
      emptyBody: 'सहेजी गई जाँच समय के अनुसार यहाँ दिखेंगी।',
    },
    settings: {
      title: 'सेटिंग्स और जानकारी',
      languageTitle: 'भाषा / Language',
      languageSub: 'आशा कार्यकर्ताओं के लिए ऐप की भाषा चुनें।',
      offlineTitle: 'ऑफ़लाइन स्थिति',
      offlineNotReady: 'ऑफ़लाइन फ़ाइलें तैयार हो रही हैं…',
      dataTitle: 'डिवाइस डेटा',
      clearAllBtn: 'सभी सहेजे गए रिकॉर्ड हटाएँ',
      confirmClearTitle: 'सभी रिकॉर्ड हटाएँ?',
      confirmClearBody: 'इससे इस फ़ोन के सभी जाँच रिकॉर्ड स्थायी रूप से मिट जाएँगे।',
      confirmYes: 'सब हटाएँ',
      cancel: 'रद्द करें',
      aboutTitle: 'नेत्रस्क्रीन के बारे में',
      howBody:
        'नेत्रस्क्रीन डिवाइस पर MobileNetV3-Small ONNX एम्बेडिंग, 202 क्लिनिकल संदर्भ फ़ोटो और आपके सहेजे गए रिकॉर्ड से निचली पलक की जाँच करता है।',
      limitsTitle: 'महत्वपूर्ण सीमाएँ',
      limitsList: [
        'यह केवल प्रारंभिक जाँच उपकरण है — चिकित्सा निदान या खून की जाँच का विकल्प नहीं।',
        'संदर्भ फ़ोटो का भारत में क्लिनिकल सत्यापन नहीं हुआ है; सुपरवाइज़्ड मॉडल के लिए CP-AnemiC लेबल आवश्यक हैं।',
        'कम रोशनी, तेज चमक, कैमरा रंग संतुलन या आँख की लाली परिणाम बदल सकते हैं।',
        'यह हीमोग्लोबिन का मान नहीं बताता।',
      ],
      metricsTitle: 'मॉडल स्थिति और आंकड़े',
      metricsMockNotice:
        'सक्रिय: 202 संदर्भ फ़ोटो और स्थानीय रिकॉर्ड के साथ MobileNetV3-Small ONNX दृश्य मिलान और पीलापन अनुमान।',
      configErrorNotice: 'सुपरवाइज़्ड मॉडल कॉन्फ़िगरेशन लोड नहीं हो सका।',
      metricsFields: {
        dataset: 'डेटासेट',
        split: 'विभाजन',
        sensitivity: 'सेंसिटिविटी',
        specificity: 'स्पेसिफिसिटी',
        auc: 'ROC AUC',
        accuracy: 'सटीकता',
        confusionMatrix: 'कन्फ्यूज़न मैट्रिक्स (TN / FP / FN / TP)',
      },
      deviceDataLine: 'सभी फ़ोटो और रिकॉर्ड इसी डिवाइस पर सुरक्षित रहते हैं।',
    },
  },
};
