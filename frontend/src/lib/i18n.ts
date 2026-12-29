export const locales = ["en", "hi"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

const en = {
  nav: { home: "Home", about: "About", news: "News & updates", gallery: "Photos", videos: "Videos", archives: "Archives", achievements: "Achievements", contact: "Contact" },
  skip: "Skip to main content",
  menu: "Menu",
  close: "Close",
  switchTo: "हिन्दी",
  switchLabel: "हिन्दी में पढ़ें",
  home: {
    about: "Read the full profile", contact: "Get in touch", latest: "Latest updates", allNews: "All news and updates",
    photos: "Photographs", allPhotos: "All albums", videos: "Videos", allVideos: "All videos",
    achievements: "Achievements", allAchievements: "All achievements", reach: "Write, call or message",
    reachBody: "Every message is read. You will normally hear back within two working days.",
  },
  about: { title: "About", biography: "Background", mission: "Mission", vision: "Vision", updated: "Profile updated" },
  news: {
    title: "News and updates", intro: "Daily posts, announcements and activities, newest first.", all: "All", search: "Search updates",
    searchButton: "Search", none: "No updates match this filter yet.", resultsFor: "Results for", read: "Read the full update",
    related: "More updates", share: "Share on WhatsApp", back: "All news and updates",
  },
  gallery: { title: "Photo gallery", intro: "Albums from events, visits and programmes.", none: "No albums have been published yet.", photos: "photographs", back: "All albums", open: "Open photograph", previous: "Previous photograph", next: "Next photograph", of: "of" },
  videos: { title: "Video gallery", intro: "Recorded speeches, events and programme films.", none: "No videos have been published yet.", play: "Play video" },
  archives: {
    title: "Archives", intro: "Everything published on this site, arranged by month.", none: "Nothing has been published yet.",
    choose: "Choose a month to see what was published.", posts: "Posts", albums: "Albums", videos: "Videos", documents: "Documents",
    nothing: "Nothing was published in this month.", allDocs: "All documents", download: "Download",
  },
  achievements: { title: "Achievements", intro: "Recognitions and milestones, most recent first.", none: "No achievements have been added yet.", from: "Awarded by" },
  contact: {
    title: "Contact", intro: "Use the form, or reach the office directly by phone, WhatsApp or email.",
    phone: "Phone", whatsapp: "WhatsApp", whatsappAction: "Message on WhatsApp", email: "Email", address: "Office", hours: "Office hours",
    name: "Your name", emailField: "Email address", phoneField: "Phone number", subject: "Subject", message: "Message",
    contactHint: "Give an email address or a phone number, so the office can reply.",
    send: "Send message", sending: "Sending", sent: "Message sent", sentBody: "Thank you. The office has received your message and will reply using the contact details you gave.",
    another: "Send another message", failed: "The message could not be sent. Check your connection and try again.",
    tooMany: "Too many messages were sent from this connection. Try again in an hour, or call the office.",
    required: "This field is required.", privacy: "Your details are used only to reply to this message.",
  },
  footer: { pages: "Pages", reach: "Contact", follow: "Follow", rights: "All rights reserved." },
  notFound: { title: "This page does not exist", body: "The link may be old, or the page may have been moved.", home: "Go to the homepage" },
  error: { title: "This page could not be loaded", body: "Something went wrong on our side. Try again in a moment.", retry: "Try again" },
  page: { previous: "Newer", next: "Older", label: "Pages" },
  months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

const hi: typeof en = {
  nav: { home: "मुखपृष्ठ", about: "परिचय", news: "समाचार", gallery: "चित्र", videos: "वीडियो", archives: "अभिलेख", achievements: "उपलब्धियाँ", contact: "संपर्क" },
  skip: "मुख्य सामग्री पर जाएँ",
  menu: "मेनू",
  close: "बंद करें",
  switchTo: "English",
  switchLabel: "Read in English",
  home: {
    about: "पूरा परिचय पढ़ें", contact: "संपर्क करें", latest: "ताज़ा समाचार", allNews: "सभी समाचार और सूचनाएँ",
    photos: "चित्र", allPhotos: "सभी एल्बम", videos: "वीडियो", allVideos: "सभी वीडियो",
    achievements: "उपलब्धियाँ", allAchievements: "सभी उपलब्धियाँ", reach: "लिखें, फ़ोन करें या संदेश भेजें",
    reachBody: "हर संदेश पढ़ा जाता है। सामान्यतः दो कार्य दिवसों में उत्तर मिल जाता है।",
  },
  about: { title: "परिचय", biography: "पृष्ठभूमि", mission: "ध्येय", vision: "दृष्टि", updated: "परिचय अद्यतन" },
  news: {
    title: "समाचार और सूचनाएँ", intro: "दैनिक पोस्ट, घोषणाएँ और गतिविधियाँ, नवीनतम पहले।", all: "सभी", search: "समाचार खोजें",
    searchButton: "खोजें", none: "इस चयन में अभी कोई समाचार नहीं है।", resultsFor: "खोज परिणाम", read: "पूरा समाचार पढ़ें",
    related: "और समाचार", share: "व्हाट्सऐप पर साझा करें", back: "सभी समाचार और सूचनाएँ",
  },
  gallery: { title: "चित्र दीर्घा", intro: "कार्यक्रमों, भ्रमण और आयोजनों के एल्बम।", none: "अभी कोई एल्बम प्रकाशित नहीं हुआ है।", photos: "चित्र", back: "सभी एल्बम", open: "चित्र खोलें", previous: "पिछला चित्र", next: "अगला चित्र", of: "/" },
  videos: { title: "वीडियो दीर्घा", intro: "भाषण, कार्यक्रम और गतिविधियों के वीडियो।", none: "अभी कोई वीडियो प्रकाशित नहीं हुआ है।", play: "वीडियो चलाएँ" },
  archives: {
    title: "अभिलेख", intro: "इस वेबसाइट पर प्रकाशित सारी सामग्री, माहवार।", none: "अभी कुछ प्रकाशित नहीं हुआ है।",
    choose: "प्रकाशित सामग्री देखने के लिए कोई माह चुनें।", posts: "पोस्ट", albums: "एल्बम", videos: "वीडियो", documents: "दस्तावेज़",
    nothing: "इस माह कुछ प्रकाशित नहीं हुआ।", allDocs: "सभी दस्तावेज़", download: "डाउनलोड",
  },
  achievements: { title: "उपलब्धियाँ", intro: "सम्मान और महत्वपूर्ण पड़ाव, नवीनतम पहले।", none: "अभी कोई उपलब्धि नहीं जोड़ी गई है।", from: "प्रदाता" },
  contact: {
    title: "संपर्क", intro: "फ़ॉर्म भरें, या फ़ोन, व्हाट्सऐप अथवा ईमेल से सीधे कार्यालय से संपर्क करें।",
    phone: "फ़ोन", whatsapp: "व्हाट्सऐप", whatsappAction: "व्हाट्सऐप पर संदेश भेजें", email: "ईमेल", address: "कार्यालय", hours: "कार्यालय समय",
    name: "आपका नाम", emailField: "ईमेल पता", phoneField: "फ़ोन नंबर", subject: "विषय", message: "संदेश",
    contactHint: "ईमेल या फ़ोन नंबर में से कोई एक अवश्य दें, ताकि कार्यालय उत्तर दे सके।",
    send: "संदेश भेजें", sending: "भेजा जा रहा है", sent: "संदेश भेज दिया गया", sentBody: "धन्यवाद। आपका संदेश कार्यालय को मिल गया है। आपके दिए संपर्क पर उत्तर भेजा जाएगा।",
    another: "एक और संदेश भेजें", failed: "संदेश नहीं भेजा जा सका। इंटरनेट जाँचकर पुनः प्रयास करें।",
    tooMany: "इस कनेक्शन से बहुत अधिक संदेश भेजे गए हैं। एक घंटे बाद प्रयास करें या कार्यालय को फ़ोन करें।",
    required: "यह जानकारी आवश्यक है।", privacy: "आपकी जानकारी का उपयोग केवल इस संदेश का उत्तर देने के लिए होगा।",
  },
  footer: { pages: "पृष्ठ", reach: "संपर्क", follow: "सोशल मीडिया", rights: "सर्वाधिकार सुरक्षित।" },
  notFound: { title: "यह पृष्ठ उपलब्ध नहीं है", body: "संभव है कि लिंक पुराना हो या पृष्ठ हटा दिया गया हो।", home: "मुखपृष्ठ पर जाएँ" },
  error: { title: "यह पृष्ठ नहीं खुल सका", body: "हमारी ओर से कुछ त्रुटि हुई है। थोड़ी देर बाद पुनः प्रयास करें।", retry: "पुनः प्रयास करें" },
  page: { previous: "नए", next: "पुराने", label: "पृष्ठ" },
  months: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

export type Dict = typeof en;
export const dict = (locale: Locale): Dict => (locale === "hi" ? hi : en);

const TZ = "Asia/Kolkata";
const tag = (l: Locale) => (l === "hi" ? "hi-IN" : "en-IN");

export const formatDate = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(tag(l), { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(iso));

/** Parts for the dated "diary" rail: day number, short month, year. */
export function dateParts(iso: string, l: Locale) {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(tag(l), { ...o, timeZone: TZ }).format(d);
  return { day: part({ day: "2-digit" }), month: part({ month: "short" }), year: part({ year: "numeric" }) };
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** hreflang alternates + canonical for a path without its locale prefix. */
export function alternates(locale: Locale, path: string) {
  const p = path === "/" ? "" : path;
  return { canonical: `/${locale}${p}`, languages: { en: `/en${p}`, hi: `/hi${p}`, "x-default": `/en${p}` } };
}
export const NAV = ["about", "news", "gallery", "contact"] as const;
