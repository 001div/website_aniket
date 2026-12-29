"""
Fills an empty site with clearly fictional sample content so the design can be
reviewed before real content is entered. Everything it creates can be edited
or deleted from the admin panel. Not meant for a live site.
"""
import io
import random
from datetime import timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from PIL import Image, ImageDraw

from content.models import Achievement, Album, Announcement, Banner, Category, Document, Photo, Post, Profile, SiteSettings
from content.uploads import store_upload

PALETTES = [
    ("#0A259E", "#E0B12B", "#EEF2FB"), ("#1638B5", "#F5DF96", "#DCE4F5"), ("#06186E", "#C9D3EA", "#E0B12B"),
    ("#2545B8", "#F7E2A6", "#0A259E"), ("#EEF2FB", "#0A259E", "#E0B12B"), ("#D9A21B", "#0A259E", "#FFF6DC"),
]


def picture(seed, size=(1600, 1067), portrait=False):
    rnd = random.Random(seed)
    bg, a, b = PALETTES[seed % len(PALETTES)]
    img = Image.new("RGB", size, bg)
    d = ImageDraw.Draw(img)
    w, h = size
    if portrait:
        d.rectangle([0, int(h * 0.72), w, h], fill=a)
        d.ellipse([w * 0.33, h * 0.2, w * 0.67, h * 0.2 + w * 0.34], fill=b)
        d.pieslice([w * 0.14, h * 0.5, w * 0.86, h * 1.25], 180, 360, fill=b)
    else:
        horizon = int(h * rnd.uniform(0.5, 0.7))
        d.rectangle([0, horizon, w, h], fill=a)
        r = int(h * rnd.uniform(0.14, 0.24))
        cx = int(w * rnd.uniform(0.2, 0.8))
        d.ellipse([cx - r, horizon - 2 * r, cx + r, horizon], fill=b)
        for i in range(rnd.randint(3, 7)):
            x = int(w * (0.08 + i * 0.13))
            d.rectangle([x, horizon - int(h * rnd.uniform(0.05, 0.22)), x + int(w * 0.05), horizon], fill=b)
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return SimpleUploadedFile(f"sample-{seed}.png", buf.getvalue(), content_type="image/png")


def pdf(title):
    body = f"BT /F1 20 Tf 72 720 Td ({title}) Tj ET".encode()
    data = (
        b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
        b"2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n"
        b"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R"
        b"/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>endobj\n"
        b"4 0 obj<</Length " + str(len(body)).encode() + b">>stream\n" + body + b"\nendstream endobj\n"
        b"trailer<</Root 1 0 R>>\n%%EOF\n"
    )
    return SimpleUploadedFile("sample-report.pdf", data, content_type="application/pdf")


POSTS = [
    ("Free eye camp screens 412 residents in Rampur block", "रामपुर ब्लॉक में निःशुल्क नेत्र शिविर, 412 लोगों की जाँच",
     "Doctors from the district hospital examined residents of eleven villages; 63 were referred for cataract surgery at no cost.",
     "जिला अस्पताल के चिकित्सकों ने ग्यारह गाँवों के निवासियों की जाँच की; 63 लोगों को निःशुल्क मोतियाबिंद ऑपरेशन के लिए भेजा गया।",
     "health", "Rampur", "रामपुर"),
    ("Evening study centre opens in Ward 14", "वार्ड 14 में सायंकालीन अध्ययन केंद्र शुरू",
     "The centre offers a quiet room, textbooks and two volunteer tutors for students of classes 6 to 10, every day from 5 to 8 pm.",
     "केंद्र में कक्षा 6 से 10 के विद्यार्थियों के लिए शांत कक्ष, पाठ्यपुस्तकें और दो स्वयंसेवी शिक्षक प्रतिदिन शाम 5 से 8 बजे तक उपलब्ध हैं।",
     "education", "Ward 14", "वार्ड 14"),
    ("Monthly public hearing: 38 applications received", "मासिक जनसुनवाई: 38 आवेदन प्राप्त",
     "Most applications concerned pensions and ration cards. Each applicant received a receipt number to follow up.",
     "अधिकांश आवेदन पेंशन और राशन कार्ड से संबंधित रहे। हर आवेदक को आगे की जानकारी के लिए रसीद संख्या दी गई।",
     "public-hearing", "Trust office", "न्यास कार्यालय"),
    ("Two hundred saplings planted along the canal road", "नहर मार्ग पर दो सौ पौधे लगाए गए",
     "Neem, peepal and jamun saplings were planted with tree guards. A local youth group has taken charge of watering.",
     "नीम, पीपल और जामुन के पौधे ट्री-गार्ड के साथ लगाए गए। सिंचाई की ज़िम्मेदारी स्थानीय युवा समूह ने ली है।",
     "environment", "Canal road", "नहर मार्ग"),
    ("Tailoring course: second batch of 30 women completes training", "सिलाई प्रशिक्षण: 30 महिलाओं के दूसरे बैच ने प्रशिक्षण पूरा किया",
     "Each trainee received a certificate and a sewing machine on easy instalments through the self-help group.",
     "हर प्रशिक्षु को प्रमाणपत्र और स्वयं सहायता समूह के माध्यम से आसान किस्तों पर सिलाई मशीन दी गई।",
     "livelihood", "Community hall", "सामुदायिक भवन"),
    ("Winter blanket distribution begins at the night shelter", "रैन बसेरे में शीतकालीन कंबल वितरण शुरू",
     "The first 150 blankets were handed out on Sunday night. Distribution continues every evening this week.",
     "रविवार रात पहले 150 कंबल वितरित किए गए। इस सप्ताह हर शाम वितरण जारी रहेगा।",
     "health", "Night shelter", "रैन बसेरा"),
    ("Scholarship forms for 2026 are now available", "वर्ष 2026 के छात्रवृत्ति फ़ॉर्म अब उपलब्ध",
     "Students of classes 9 to 12 from families with annual income under ₹2.5 lakh may apply before the last date.",
     "₹2.5 लाख से कम वार्षिक आय वाले परिवारों के कक्षा 9 से 12 के विद्यार्थी अंतिम तिथि से पहले आवेदन कर सकते हैं।",
     "education", "", ""),
]
CATEGORIES = {
    "health": ("Health", "स्वास्थ्य"), "education": ("Education", "शिक्षा"), "public-hearing": ("Public hearing", "जनसुनवाई"),
    "environment": ("Environment", "पर्यावरण"), "livelihood": ("Livelihood", "आजीविका"),
}
BODY_EN = (
    "{summary}\n\n## What happened\n\nVolunteers arrived at eight in the morning to set up registration desks. "
    "By noon the queue had reached the main road, so a second desk was opened for senior citizens.\n\n"
    "- Registration stayed open until the last person was seen\n- Drinking water and seating were arranged on site\n"
    "- A follow-up visit is planned next month\n\n> This is sample text. Replace it with your own report from the admin panel.\n"
)
BODY_HI = (
    "{summary}\n\n## क्या हुआ\n\nस्वयंसेवक सुबह आठ बजे पंजीकरण डेस्क लगाने पहुँचे। दोपहर तक कतार मुख्य सड़क तक पहुँच गई, "
    "इसलिए वरिष्ठ नागरिकों के लिए दूसरा डेस्क खोला गया।\n\n- अंतिम व्यक्ति तक पंजीकरण खुला रहा\n- पेयजल और बैठने की व्यवस्था की गई\n"
    "- अगले माह पुनः शिविर प्रस्तावित है\n\n> यह नमूना पाठ है। इसे एडमिन पैनल से अपनी रिपोर्ट से बदलें।\n"
)


class Command(BaseCommand):
    help = "Adds fictional sample content to an empty site."

    def handle(self, *args, **options):
        if Post.objects.exists():
            raise CommandError("This site already has posts; sample content was not added.")
        img = lambda seed, **kw: store_upload(picture(seed, **kw), None, "Sample illustration", "नमूना चित्र")  # noqa: E731
        now = timezone.now()

        site = SiteSettings.load()
        site.site_name_en, site.site_name_hi = "Aniket Dhanuk", "अनिकेत धानुक"
        site.tagline_en, site.tagline_hi = "Azad Samaj Party (Kanshi Ram)", "आज़ाद समाज पार्टी (कांशीराम)"
        site.meta_description_en = "Official website of Aniket Dhanuk — Azad Samaj Party (Kanshi Ram). Updates, public outreach, gallery and contact."
        site.meta_description_hi = "अनिकेत धानुक — आज़ाद समाज पार्टी (कांशीराम) की आधिकारिक वेबसाइट। जनसंपर्क, समाचार, चित्र दीर्घा और संपर्क।"
        site.phone, site.whatsapp, site.email = "+91 00000 00000", "910000000000", "office@example.org"
        site.address_en, site.address_hi = "12 Station Road, Sample Nagar 000000", "12 स्टेशन रोड, नमूना नगर 000000"
        site.office_hours_en, site.office_hours_hi = "Monday to Saturday, 10 am to 5 pm", "सोमवार से शनिवार, सुबह 10 से शाम 5 बजे"
        site.save()

        p = Profile.load()
        p.name_en, p.name_hi = "Aniket Dhanuk", "अनिकेत धानुक"
        p.designation_en, p.designation_hi = "Azad Samaj Party (Kanshi Ram) • Public Leader", "आज़ाद समाज पार्टी (कांशीराम) • जननेता"
        p.intro_en = "Dedicated to social justice, equality, education and grassroots empowerment. Follow ongoing public outreach, community programmes and ways to connect."
        p.intro_hi = "सामाजिक न्याय, समानता, शिक्षा और जन-सशक्तिकरण के लिए समर्पित। जनसंपर्क कार्यक्रमों, सामुदायिक पहलों और संपर्क माध्यमों की जानकारी यहाँ देखें।"
        p.biography_en = "Aniket Dhanuk is a political leader and social worker associated with the Azad Samaj Party (Kanshi Ram).\n\nFocused on standing with ordinary citizens, raising local issues, and strengthening access to education, dignity and opportunity.\n\nReplace this biography from **Admin → Profile**."
        p.biography_hi = "अनिकेत धानुक आज़ाद समाज पार्टी (कांशीराम) से जुड़े एक जननेता एवं सामाजिक कार्यकर्ता हैं।\n\nवे आम नागरिकों की आवाज़ उठाने, स्थानीय समस्याओं के समाधान और शिक्षा, सम्मान व अवसरों को हर वर्ग तक पहुँचाने के लिए निरंतर कार्यरत हैं।\n\nयह परिचय **Admin → Profile** से बदलें।"
        p.mission_en = "To bring basic health care, a place to study and a way to earn within reach of every family in the district."
        p.mission_hi = "ज़िले के हर परिवार तक बुनियादी स्वास्थ्य सेवा, पढ़ने की जगह और कमाई का साधन पहुँचाना।"
        p.vision_en = "A district where no one misses treatment or school for want of money or distance."
        p.vision_hi = "ऐसा ज़िला जहाँ पैसे या दूरी के कारण कोई इलाज या पढ़ाई से वंचित न रहे।"
        p.portrait = img(101, size=(1200, 1500), portrait=True)
        p.highlights = [
            {"value": "22", "label_en": "years of work", "label_hi": "वर्षों का कार्य"},
            {"value": "140", "label_en": "health camps held", "label_hi": "स्वास्थ्य शिविर"},
            {"value": "9", "label_en": "study centres", "label_hi": "अध्ययन केंद्र"},
            {"value": "1,850", "label_en": "women trained", "label_hi": "प्रशिक्षित महिलाएँ"},
        ]
        p.save()

        cats = {slug: Category.objects.create(name_en=en, name_hi=hi, slug=slug) for slug, (en, hi) in CATEGORIES.items()}
        for i, (ten, thi, sen, shi, cat, len_, lhi) in enumerate(POSTS):
            Post.objects.create(
                title_en=ten, title_hi=thi, summary_en=sen, summary_hi=shi,
                body_en=BODY_EN.format(summary=sen), body_hi=BODY_HI.format(summary=shi),
                category=cats[cat], location_en=len_, location_hi=lhi, cover=img(i),
                status="published", published_at=now - timedelta(days=i * 4, hours=i), is_featured=i == 0,
            )
        old = Post.objects.last()
        old.published_at = now - timedelta(days=400)
        old.save()

        Banner.objects.create(
            title_en="Health camps in every block, every month", title_hi="हर ब्लॉक में, हर महीने स्वास्थ्य शिविर",
            subtitle_en="See this month's camp calendar and locations.", subtitle_hi="इस माह के शिविरों की तिथियाँ और स्थान देखें।",
            image=img(11), link_url="/news", link_label_en="Read the updates", link_label_hi="समाचार पढ़ें", order=1,
        )
        Banner.objects.create(
            title_en="Nine study centres, open every evening", title_hi="नौ अध्ययन केंद्र, हर शाम खुले",
            image=img(14), link_url="/gallery", link_label_en="See the photographs", link_label_hi="चित्र देखें", order=2,
        )
        Announcement.objects.create(
            text_en="Next public hearing: first Monday of the month, 11 am, at the trust office.",
            text_hi="अगली जनसुनवाई: माह का पहला सोमवार, सुबह 11 बजे, न्यास कार्यालय में।", link_url="/contact",
        )

        albums = [("Eye camp at Rampur", "रामपुर नेत्र शिविर", 3), ("Study centre opening, Ward 14", "वार्ड 14 अध्ययन केंद्र का शुभारंभ", 9),
                  ("Plantation drive", "पौधारोपण अभियान", 16)]
        for a, (en, hi, days) in enumerate(albums):
            album = Album.objects.create(title_en=en, title_hi=hi, event_date=(now - timedelta(days=days)).date(),
                                         description_en="Sample album.", description_hi="नमूना एल्बम।")
            for n in range(6):
                size = (1067, 1600) if n % 3 == 1 else (1600, 1067)
                Photo.objects.create(album=album, image=img(20 + a * 10 + n, size=size), order=n,
                                     caption_en=f"Sample photograph {n + 1}", caption_hi=f"नमूना चित्र {n + 1}")

        for year, en, hi, ien, ihi in [
            (2024, "State award for community health", "सामुदायिक स्वास्थ्य के लिए राज्य पुरस्कार", "Department of Health (sample)", "स्वास्थ्य विभाग (नमूना)"),
            (2021, "Recognised as a model study centre network", "आदर्श अध्ययन केंद्र शृंखला के रूप में मान्यता", "District Education Office (sample)", "ज़िला शिक्षा कार्यालय (नमूना)"),
            (2018, "1,000th woman completes the tailoring course", "सिलाई प्रशिक्षण पूरा करने वाली 1,000वीं महिला", "", ""),
            (2004, "Trust registered; first weekly clinic opens", "न्यास का पंजीयन; पहला साप्ताहिक क्लिनिक शुरू", "", ""),
        ]:
            Achievement.objects.create(
                title_en=en, title_hi=hi, issuer_en=ien, issuer_hi=ihi, date=f"{year}-03-15",
                description_en="Sample description of the recognition and what it was given for.",
                description_hi="सम्मान और उसके कारण का नमूना विवरण।",
            )

        Document.objects.create(
            title_en="Annual report 2025-26 (sample)", title_hi="वार्षिक प्रतिवेदन 2025-26 (नमूना)",
            file=store_upload(pdf("Sample annual report"), None), published_at=now - timedelta(days=30),
        )
        self.stdout.write(self.style.SUCCESS("Sample content added."))
