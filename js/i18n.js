import { readPreference, savePreference } from './preferences.js';

/**
 * Lightweight Bilingual EN / हिन्दी (Hindi) Switcher.
 * Demonstrates Aryan Ahirwar's flagship Hindi-first cybersecurity education mission
 * while setting proper lang attributes for assistive technologies (WCAG 3.1.2).
 */
const STORAGE_KEY = 'vh_lang';

const TRANSLATIONS = {
  hi: {
    'linkedin.source': 'LinkedIn प्रोफ़ाइल देखें ↗',
    'linkedin.certificates': 'प्रमाणपत्र',
    'linkedin.jump': 'प्रमाणपत्र देखें ↓',
    'linkedin.featured': 'चुनिंदा प्रोजेक्ट',
    'linkedin.inkflow': 'Inkflow ब्राउज़र में टाइप किए गए नोट्स को हस्तलिखित रूप देता है। अपने अक्षर ट्रेस करें, ऑफ़लाइन काम करें और पन्ने को PDF या चित्र के रूप में सहेजें।',
    'linkedin.darkwin': 'DarkWin विद्यार्थियों को Windows पर साइबर सुरक्षा लैब बनाने में मदद करता है। इसमें सेटअप स्क्रिप्ट, टूल की सूची और सिस्टम की ज़रूरतें समझाने वाली गाइड हैं।',
    'profile.study': 'शिक्षा',
    'profile.degree': 'कंप्यूटर एप्लिकेशन',
    'profile.start': 'जुलाई 2023',
    'profile.date': 'अप्रैल 2026',
    'profile.publication': 'कक्षा में ऊर्जा की बचत पर शोध',
    'profile.studyText': 'मैंने कंप्यूटर विज़न और IoT से कक्षाओं में बिजली की बर्बादी कम करने पर शोध पत्र का सहलेखन किया। इस अध्ययन में एक आम समस्या पर ध्यान दिया गया है। चुपचाप पढ़ रहे विद्यार्थी की मौजूदगी का पता मोशन सेंसर को हमेशा नहीं चलता।',
    'profile.help': 'मदद',
    'skills.rating': 'स्व-मूल्यांकन',
    'projects.grid': 'ग्रिड',
    'projects.list': 'सूची',
    'projects.open': 'GitHub पर देखें ↗',
    'faq.link0': 'मेरे बारे में',
    'faq.link1': 'प्रशिक्षण देखें',
    'faq.link2': 'शोध पढ़ें',
    'faq.link3': 'प्रोजेक्ट देखें',
    'faq.link4': 'संपर्क करें',
    'topic.security': 'सुरक्षा समीक्षा',
    'topic.training': 'हिन्दी कार्यशाला',
    'topic.paper': 'शोध में सहयोग',
    'contact.direct': 'सीधा संपर्क',
    'contact.compose': 'ईमेल लिखें ↗',
    'footer.top': 'ऊपर जाएँ ↑',
    'paper.cite': 'शोध का उद्धरण',
    'paper.export': 'BibTeX डाउनलोड करें',
    'paper.print': 'प्रिंट करें',
    'paper.read': 'शोध पत्र के लिंक',
    'training.practice': 'छोटी प्रश्नोत्तरी',
    'intro.role': 'साइबर सुरक्षा शोधकर्ता',
    'intro.terminal': 'टर्मिनल खोलें',
    'intro.globe': '3D ग्लोब',
    'intro.location': 'मध्य प्रदेश, भारत',
    'ui.sound': 'ध्वनि प्रभाव',
    'ui.aboutTag': '[ 01_परिचय ]',
    'ui.researchTag': '[ 02_प्रकाशित शोध ]',
    'ui.skillsTag': '[ 03_कौशल ]',
    'ui.repoTag': '[ 04_प्रोजेक्ट ]',
    'ui.trainingTag': '[ 05_हिन्दी प्रशिक्षण ]',
    'ui.faqTag': '[ 06_सवाल ]',
    'ui.contactTag': '[ 07_संपर्क ]',
    'ui.repos': 'सार्वजनिक प्रोजेक्ट',
    'ui.stars': 'सूचीबद्ध प्रोजेक्ट के स्टार',
    'ui.followers': 'फ़ॉलोअर',
    'ui.journal': 'समीक्षित शोध पत्रिका',
    'ui.published': 'प्रकाशित 23 अप्रैल 2026',
    'ui.web': 'वेब ऐप सुरक्षा जाँच',
    'ui.osint': 'OSINT और जानकारी एकत्र करना',
    'ui.bounty': 'बग बाउंटी',
    'ui.automation': 'सुरक्षा ऑटोमेशन',
    'ui.ai': 'AI और IoT शोध',
    'ui.education': 'हिन्दी में साइबर सुरक्षा प्रशिक्षण',
    'ui.verified': 'सत्यापित',
    'ui.active': 'सक्रिय',
    'ui.publishedState': 'प्रकाशित',
    'ui.featured': 'प्रमुख',
    'ui.channel': 'YouTube चैनल',
    'ui.telegram': 'Telegram समूह',
    'ui.phoneCall': 'फ़ोन करें',
    'ui.sitemap': 'साइटमैप',
    'ui.portfolio': 'मुख्य पृष्ठ',
    'lang.toggle': ' भाषा बदलें',
    'paper.back': '← पोर्टफ़ोलियो पर जाएँ',
    'paper.skip': 'शोध पत्र पर जाएँ',
    'paper.journal': 'पत्रिका',
    'paper.doi': 'स्थायी DOI',
    'paper.record': 'Zenodo पर देखें',
    'paper.abstract': 'सारांश',
    'paper.body': 'खाली या आंशिक रूप से भरी कक्षाओं में रोशनी, पंखे और वातानुकूलन चालू रहने से बिजली व्यर्थ होती है। यह अध्ययन कंप्यूटर विज़न और IoT से कक्षा में मौजूद लोगों की संख्या का स्थानीय स्तर पर अनुमान लगाने वाली प्रणाली का मूल्यांकन करता है। यह प्रणाली अलग-अलग हिस्सों में उपस्थिति के अनुसार उपकरणों को नियंत्रित करती है, ताकि विद्यार्थियों की सुविधा बनाए रखते हुए ऊर्जा की बचत हो।',
    'paper.arch': 'प्रणाली की प्रमुख विशेषताएँ',
    'paper.edge': '01. स्थानीय कंप्यूटर विज़न',
    'paper.edgeBody': 'कक्षा के वीडियो से बैठे और चलते हुए लोगों की उपस्थिति का पता लगाया जाता है। इससे इन्फ्रारेड सेंसर की सीमाओं को दूर करने में मदद मिलती है।',
    'paper.iot': '02. IoT से स्वचालित नियंत्रण',
    'paper.iotBody': 'माइक्रोकंट्रोलर और रिले कक्षा के अलग-अलग हिस्सों में उपस्थिति के अनुसार रोशनी और वेंटिलेशन नियंत्रित करते हैं।',
    'paper.impact': '03. परिसर में ऊर्जा की बचत',
    'paper.impactBody': 'कक्षाओं के बीच के समय में बिजली की बर्बादी कम होती है। सामान्य हार्डवेयर से यह प्रणाली अन्य कक्षाओं में भी लगाई जा सकती है।',
    'nav.hero': 'परिचय',
    'drawer.hero': 'परिचय',
    'nav.about': 'प्रोफ़ाइल',
    'drawer.about': 'प्रोफ़ाइल',
    'nav.research': 'शोध',
    'drawer.research': 'शोध',
    'nav.skills': 'कौशल',
    'drawer.skills': 'कौशल',
    'nav.projects': 'प्रोजेक्ट',
    'drawer.projects': 'प्रोजेक्ट',
    'nav.training': 'प्रशिक्षण',
    'drawer.training': 'प्रशिक्षण',
    'nav.faq': 'सवाल',
    'drawer.faq': 'सवाल',
    'nav.contact': 'संपर्क',
    'drawer.contact': 'संपर्क',
    'skip': 'मुख्य सामग्री पर जाएँ',
    'drawer.hint': 'बंद करने के लिए बाएँ स्वाइप करें या Esc दबाएँ',
    'hero.summary0': 'मैं ओपन-सोर्स सुरक्षा टूल बनाता हूँ, AI और IoT पर शोध करता हूँ और हिन्दी में एथिकल हैकिंग सिखाता हूँ।',
    'hero.projects': 'प्रोजेक्ट देखें',
    'hero.paper': 'शोध पत्र',
    'cmd.input': 'टर्मिनल कमांड',
    'cmd.run': 'चलाएँ',
    'bio0': 'मैं शुजालपुर, मध्य प्रदेश से हूँ और सेज विश्वविद्यालय, इंदौर में बीसीए का छात्र हूँ।',
    'bio1': 'ReconMaster, VIPSQLi और DarkWin-AATK जैसे टूल बनाने के साथ मैंने कंप्यूटर विज़न और IoT की मदद से ऊर्जा प्रबंधन पर शोध किया। यह शोध 2026 में Vindhyan Bloom Research Journal में प्रकाशित हुआ।',
    'bio2': 'मैं विद्यार्थियों को हिन्दी में सिखाता हूँ कि लैब में अभ्यास कैसे करें, तय दायरे में कैसे रहें और सुरक्षा खामियों की सूचना ज़िम्मेदारी से कैसे दें।',
    'research.authors': 'लेखक',
    'research.journal': 'प्रकाशक',
    'research.ref': 'शोध पत्र संख्या',
    'research.abstract0': 'कंप्यूटर विज़न से यह पता चलता है कि कक्षा के किन हिस्सों में विद्यार्थी बैठे हैं। IoT रिले हर हिस्से की रोशनी और वेंटिलेशन नियंत्रित करते हैं। इससे खाली कतारों की लाइट बंद रह सकती है।',
    'research.dossier': 'शोध पत्र पढ़ें',
    'research.view': 'पत्रिका में देखें',
    'research.pdf': 'PDF डाउनलोड करें',
    'research.bib': 'BibTeX कॉपी करें',
    'research.apa': 'APA कॉपी करें',
    'intro0': 'नियमित लैब अभ्यास, ज़िम्मेदार बग बाउंटी रिपोर्टिंग और ओपन-सोर्स ऑटोमेशन से विकसित कौशल।',
    'intro1': 'मेरे GitHub प्रोजेक्ट नाम, विवरण या प्रोग्रामिंग भाषा से खोजें।',
    'intro2': 'आर्यन अहिरवार, हिन्दी में प्रशिक्षण, प्रकाशित शोध और ओपन-सोर्स टूल से जुड़े सवाल।',
    'projects.all': 'सभी प्रोजेक्ट',
    'projects.tools': 'सुरक्षा टूल',
    'projects.recon': 'जानकारी और OSINT',
    'projects.ai': 'AI और ऑटोमेशन',
    'projects.search': 'प्रोजेक्ट खोजें',
    'projects.sort': 'क्रम चुनें',
    'projects.github': 'GitHub पर सभी प्रोजेक्ट देखें',
    'sort.featured': 'विशेष प्रोजेक्ट',
    'sort.stars': 'सबसे अधिक स्टार',
    'sort.updated': 'हाल में अपडेट किए गए',
    'community': 'पाठों से जुड़े रहें',
    'question0': 'आर्यन अहिरवार कौन हैं?',
    'answer0': 'आर्यन अहिरवार एथिकल हैकर, साइबर सुरक्षा शिक्षक और VIPHACKER.100 के संस्थापक हैं। वे शुजालपुर से हैं और सेज विश्वविद्यालय, इंदौर में बीसीए के छात्र हैं।',
    'question1': 'VIPHACKER.100 का उद्देश्य क्या है?',
    'answer1': 'आर्यन ने जुलाई 2023 में यह पहल शुरू की। इसका उद्देश्य भारतीय विद्यार्थियों को हिन्दी में व्यावहारिक और कानूनी साइबर सुरक्षा प्रशिक्षण देना है।',
    'question2': 'आर्यन ने कौन सा शोध प्रकाशित किया है?',
    'answer2': 'आर्यन ने AI और IoT से कक्षा में ऊर्जा प्रबंधन पर शोध पत्र का सहलेखन किया है। यह अप्रैल 2026 में Vindhyan Bloom Research Journal के खंड 15, अंक 2 में प्रकाशित हुआ। DOI 10.5281/zenodo.19737528',
    'question3': 'VIPHACKER.100 ने कौन से ओपन-सोर्स टूल बनाए हैं?',
    'answer3': 'प्रमुख प्रोजेक्ट में ReconMaster, VIPSQLi, DarkWin-AATK, LLM-COUNCIL और PhishShield-Engine शामिल हैं।',
    'question4': 'सहयोग या प्रशिक्षण के लिए आर्यन से कैसे संपर्क करूँ?',
    'answer4': 'संपर्क अनुभाग में दिए फ़ोन, WhatsApp, ईमेल, GitHub, YouTube या Telegram से आर्यन से जुड़ें।',
    'contact.form': 'आर्यन अहिरवार को संदेश भेजें',
    'contact.bot': 'इसे खाली छोड़ें',
    'contact.name': 'नाम',
    'contact.email': 'ईमेल',
    'contact.subject': 'विषय',
    'contact.message': 'संदेश',
    'contact.send': 'संदेश भेजें',
    'contact.voice': 'फ़ोन और संदेश',
    'contact.call': 'कॉल करें',
    'contact.mail': 'ईमेल से संपर्क करें',
    'contact.links': 'सोशल मीडिया',
    'about.titleMain': 'मेरे',
    'about.titleAccent': 'बारे में',
    'about.desc': 'हिन्दी में साइबर सुरक्षा का व्यावहारिक प्रशिक्षण सुलभ बनाने के लिए मैंने 2023 में VIPHACKER.100 की स्थापना की।',
    'research.titleMain': 'प्रकाशित',
    'research.titleAccent': 'शोध पत्र (Research)',
    'research.desc': 'विद्यार्थियों को अँधेरे में रखे बिना कक्षा में बिजली कैसे बचाई जा सकती है?',
    'skills.titleMain': 'तकनीकी',
    'skills.titleAccent': 'कौशल',
    'projects.titleMain': 'ओपन-सोर्स',
    'projects.titleAccent': 'सिक्योरिटी टूल्स',
    'training.titleMain': 'हिन्दी में',
    'training.titleAccent': 'साइबर सुरक्षा',
    'training.desc': 'साइबर सुरक्षा सीख रहे हैं? पहले समझें कि वेब कैसे काम करता है। फिर तीन सवालों से अपनी समझ जाँचें।',
    'training.c1.title': 'नेटवर्किंग और Linux',
    'training.c1.body': 'जानें कि ब्राउज़र डोमेन नाम से सर्वर तक कैसे पहुँचता है। स्थानीय Linux लैब में बुनियादी कमांड का अभ्यास करें। किसी वेब पेज के लोड होने की प्रक्रिया का चित्र बनाएँ। उसमें दिखाएँ कि DNS से सर्वर का पता कब मिलता है और ब्राउज़र को पेज कब मिलता है।',
    'training.c2.title': 'वेब सुरक्षा की लैब',
    'training.c2.body': 'वेब सेशन और HTTP संदेशों को समझें। जानें कि किसी भी जाँच से पहले अनुमति क्यों ज़रूरी है।',
    'training.c3.title': 'ज़िम्मेदारी से रिपोर्ट करना',
    'training.c3.body': 'स्पष्ट रिपोर्ट लिखें, समस्या का असर बताएँ और सही टीम के साथ निजी तौर पर जानकारी साझा करें। अभ्यास के लिए एक नमूना रिपोर्ट में तीन बातें लिखें। आपने क्या देखा, उसका क्या असर है और सुधार की पुष्टि कैसे करेंगे।',
    'faq.titleMain': 'अक्सर पूछे जाने वाले',
    'faq.titleAccent': 'प्रश्न (FAQ)',
    'contact.titleMain': 'संपर्क',
    'contact.titleAccent': 'करें',
    'contact.desc':
      'सिक्योरिटी ऑडिट, बग ट्राइएज चर्चा, अकादमिक सहयोग, या हिन्दी साइबर सुरक्षा कार्यशालाओं के लिए सीधे संपर्क करें। कार्यशाला के लिए प्रतिभागियों की संख्या, उनके अनुभव का स्तर और अपनी पसंद की तारीखें लिखें।',
  },
};

export function initI18n() {
  const toggleBtn = document.getElementById('lang-toggle');
  const labelEl = document.getElementById('lang-label');
  let currentLang = readPreference(STORAGE_KEY) === 'hi' ? 'hi' : 'en';

  // Preserve the original English markup, including inline emphasis.
  const originals = new Map();
  for (const el of document.querySelectorAll('[data-i18n]')) {
    originals.set(el, [...el.childNodes]);
  }
  const attributes = [];
  for (const [key, attr] of [['hiPlaceholder', 'placeholder'], ['hiLabel', 'aria-label'], ['hiAlt', 'alt']]) {
    for (const el of document.querySelectorAll('[' + attr + ']')) {
      if (el.dataset[key]) attributes.push([el, attr, el.getAttribute(attr), el.dataset[key]]);
    }
  }

  function applyLang(lang) {
    currentLang = lang === 'hi' ? 'hi' : 'en';
    savePreference(STORAGE_KEY, currentLang);
    const hindi = currentLang === 'hi';
    document.documentElement.lang = currentLang;
    for (const [el, nodes] of originals) {
      const text = TRANSLATIONS.hi[el.dataset.i18n];
      if (hindi && text) el.textContent = text;
      else el.replaceChildren(...nodes);
    }
    for (const [el, attr, en, hi] of attributes) el.setAttribute(attr, hindi ? hi : en);
    document.dispatchEvent(new Event('portfolio-language'));

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(currentLang === 'hi'));
    }
    if (labelEl) {
      labelEl.textContent = currentLang === 'hi' ? 'हिन्दी' : 'EN';
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      applyLang(currentLang === 'en' ? 'hi' : 'en');
    });
  }

  applyLang(currentLang);

  return {
    getLang: () => currentLang,
    setLang: applyLang,
  };
}

export function translate(english, hindi) {
  return document.documentElement.lang === 'hi' ? hindi : english;
}
