(function () {
  const DATA = window.SITE_DATA;
  let lang = "en";
  let bannerIdx = 0;
  let bannerTimer = null;
  let lbPhotos = [];
  let lbIdx = 0;

  const I18N = {
    en: {
      skip: "Skip to main content",
      menu: "Menu",
      close: "Close",
      switchTo: "हिन्दी",
      switchLabel: "हिन्दी में पढ़ें",
      "nav.home": "Home",
      "nav.about": "About",
      "nav.news": "News & updates",
      "nav.gallery": "Photos",
      "nav.contact": "Contact",
      "home.about": "Read the full profile",
      "home.contact": "Get in touch",
      "home.latest": "Latest updates",
      "home.photos": "Photographs",
      "home.reach": "Write, call or message",
      "home.reachBody": "Every message is read. You will normally hear back within two working days.",
      "about.title": "About",
      "about.mission": "Mission",
      "about.vision": "Vision",
      "about.biography": "Background",
      "news.read": "Read the full update",
      "gallery.photos": "photographs",
      "gallery.previous": "Previous photograph",
      "gallery.next": "Next photograph",
      "contact.title": "Contact",
      "contact.intro": "Use the form, or reach the office directly by phone, WhatsApp or email.",
      "contact.phone": "Phone",
      "contact.whatsapp": "WhatsApp",
      "contact.whatsappAction": "Message on WhatsApp",
      "contact.email": "Email",
      "contact.address": "Office",
      "contact.hours": "Office hours",
      "contact.name": "Your name",
      "contact.emailField": "Email address",
      "contact.phoneField": "Phone number",
      "contact.subject": "Subject",
      "contact.message": "Message",
      "contact.contactHint": "Give an email address or a phone number, so the office can reply.",
      "contact.send": "Send message",
      "contact.sending": "Sending...",
      "contact.sent": "Message sent",
      "contact.sentBody": "Thank you. Your message has been sent to our office email. You can also send a quick copy on WhatsApp below if you like.",
      "contact.sentFallback": "Could not send automatically right now. Use WhatsApp or Email below to send your message directly.",
      "contact.another": "Send another message",
      "contact.privacy": "Your details are used only to reply to this message.",
      "footer.pages": "Sections",
      "footer.reach": "Contact",
      "footer.follow": "Follow",
      "footer.rights": "All rights reserved.",
    },
    hi: {
      skip: "मुख्य सामग्री पर जाएँ",
      menu: "मेनू",
      close: "बंद करें",
      switchTo: "English",
      switchLabel: "Read in English",
      "nav.home": "मुखपृष्ठ",
      "nav.about": "परिचय",
      "nav.news": "समाचार",
      "nav.gallery": "चित्र",
      "nav.contact": "संपर्क",
      "home.about": "पूरा परिचय पढ़ें",
      "home.contact": "संपर्क करें",
      "home.latest": "ताज़ा समाचार",
      "home.photos": "चित्र",
      "home.reach": "लिखें, फ़ोन करें या संदेश भेजें",
      "home.reachBody": "हर संदेश पढ़ा जाता है। सामान्यतः दो कार्य दिवसों में उत्तर मिल जाता है।",
      "about.title": "परिचय",
      "about.mission": "ध्येय",
      "about.vision": "दृष्टि",
      "about.biography": "पृष्ठभूमि",
      "news.read": "पूरा समाचार पढ़ें",
      "gallery.photos": "चित्र",
      "gallery.previous": "पिछला चित्र",
      "gallery.next": "अगला चित्र",
      "contact.title": "संपर्क",
      "contact.intro": "फ़ॉर्म भरें, या फ़ोन, व्हाट्सऐप अथवा ईमेल से सीधे कार्यालय से संपर्क करें।",
      "contact.phone": "फ़ोन",
      "contact.whatsapp": "व्हाट्सऐप",
      "contact.whatsappAction": "व्हाट्सऐप पर संदेश भेजें",
      "contact.email": "ईमेल",
      "contact.address": "कार्यालय",
      "contact.hours": "कार्यालय समय",
      "contact.name": "आपका नाम",
      "contact.emailField": "ईमेल पता",
      "contact.phoneField": "फ़ोन नंबर",
      "contact.subject": "विषय",
      "contact.message": "संदेश",
      "contact.contactHint": "ईमेल या फ़ोन नंबर में से कोई एक अवश्य दें, ताकि कार्यालय उत्तर दे सके।",
      "contact.send": "संदेश भेजें",
      "contact.sending": "भेजा जा रहा है...",
      "contact.sent": "संदेश भेज दिया गया",
      "contact.sentBody": "धन्यवाद। आपका संदेश हमारे कार्यालय के ईमेल पर भेज दिया गया है। चाहें तो नीचे व्हाट्सऐप पर भी भेज सकते हैं।",
      "contact.sentFallback": "अभी स्वतः नहीं भेजा जा सका। अपना संदेश सीधे भेजने के लिए नीचे व्हाट्सऐप या ईमेल चुनें।",
      "contact.another": "एक और संदेश भेजें",
      "contact.privacy": "आपकी जानकारी का उपयोग केवल इस संदेश का उत्तर देने के लिए होगा।",
      "footer.pages": "अनुभाग",
      "footer.reach": "संपर्क",
      "footer.follow": "सोशल मीडिया",
      "footer.rights": "सर्वाधिकार सुरक्षित।",
    },
  };

  function pick(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    const other = lang === "en" ? "hi" : "en";
    return (obj[lang] || obj[other] || "").trim();
  }

  function altText(media) {
    if (!media) return "";
    const other = lang === "en" ? "hi" : "en";
    return media[`alt_${lang}`] || media[`alt_${other}`] || "";
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
    }).format(d);
  }

  function dateParts(iso) {
    const d = new Date(iso);
    const tag = lang === "hi" ? "hi-IN" : "en-IN";
    const fmt = (o) => new Intl.DateTimeFormat(tag, { ...o, timeZone: "Asia/Kolkata" }).format(d);
    return { day: fmt({ day: "2-digit" }), month: fmt({ month: "short" }), year: fmt({ year: "numeric" }) };
  }

  function esc(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderMarkdown(text) {
    const lines = text.split(/\r?\n/);
    let html = "";
    let inList = false;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        if (inList) { html += "</ul>"; inList = false; }
        continue;
      }
      if (line.startsWith("### ")) {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<h3>${esc(line.slice(4))}</h3>`;
      } else if (line.startsWith("## ")) {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<h2>${esc(line.slice(3))}</h2>`;
      } else if (line.startsWith("- ") || line.startsWith("* ")) {
        if (!inList) { html += "<ul>"; inList = true; }
        html += `<li>${esc(line.slice(2))}</li>`;
      } else {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<p>${esc(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</p>`;
      }
    }
    if (inList) html += "</ul>";
    return html;
  }

  function applyI18n() {
    const t = I18N[lang];
    document.documentElement.lang = lang;
    document.getElementById("skip-link").textContent = t.skip;
    const langBtn = document.getElementById("lang-toggle");
    langBtn.textContent = t.switchTo;
    langBtn.setAttribute("aria-label", t.switchLabel);
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (t[key]) el.textContent = t[key];
    });
  }

  function render() {
    applyI18n();
    const s = DATA.settings;
    const p = DATA.profile;
    const t = I18N[lang];

    document.title = `${pick(s.site_name)}${pick(s.tagline) ? " | " + pick(s.tagline) : ""}`;
    document.getElementById("brand-name").textContent = pick(s.site_name);
    const logo = document.getElementById("brand-logo");
    const mark = document.getElementById("brand-mark");
    if (s.logo) {
      logo.src = s.logo.src;
      logo.alt = altText(s.logo);
      logo.hidden = false;
      mark.hidden = true;
    } else {
      logo.hidden = true;
      mark.hidden = false;
    }

    // Notice
    const noticeBar = document.getElementById("notice-bar");
    if (DATA.announcements.length > 0) {
      document.getElementById("notice-text").textContent = pick(DATA.announcements[0].text);
      noticeBar.hidden = false;
    } else {
      noticeBar.hidden = true;
    }

    // Hero
    document.getElementById("hero-name").textContent = pick(p.name);
    const roleEl = document.getElementById("hero-role");
    roleEl.textContent = pick(p.designation);
    roleEl.hidden = !pick(p.designation);
    const introEl = document.getElementById("hero-intro");
    introEl.textContent = pick(p.intro);
    introEl.hidden = !pick(p.intro);
    const portraitWrap = document.getElementById("hero-portrait-wrap");
    if (p.portrait) {
      const img = document.getElementById("hero-portrait");
      img.src = p.portrait.src;
      img.alt = altText(p.portrait);
      portraitWrap.hidden = false;
    } else {
      portraitWrap.hidden = true;
    }

    // Highlights
    const hlSec = document.getElementById("highlights-section");
    const hlList = document.getElementById("highlights-list");
    if (p.highlights && p.highlights.length > 0) {
      hlList.innerHTML = p.highlights.map((h) => `<div><dt>${esc(pick(h.label))}</dt><dd>${esc(h.value)}</dd></div>`).join("");
      hlSec.hidden = false;
    } else {
      hlSec.hidden = true;
    }

    // Banners
    const bSec = document.getElementById("banners-section");
    const bStage = document.getElementById("banner-stage");
    if (DATA.banners.length > 0) {
      bSec.hidden = false;
      const slides = DATA.banners.map((b, i) => `
        <div class="stage-slide ${i === bannerIdx ? "stage-current" : ""}">
          ${b.image ? `<img src="${b.image.src}" alt="${esc(altText(b.image))}" />` : ""}
          <div class="stage-caption">
            <p class="stage-title">${esc(pick(b.title))}</p>
            ${pick(b.subtitle) ? `<p>${esc(pick(b.subtitle))}</p>` : ""}
          </div>
        </div>
      `).join("");
      const dots = DATA.banners.length > 1
        ? `<div class="stage-dots">${DATA.banners.map((_, i) => `<button type="button" data-slide="${i}" aria-current="${i === bannerIdx}" aria-label="Slide ${i + 1}"></button>`).join("")}</div>`
        : "";
      bStage.innerHTML = slides + dots;
      bStage.querySelectorAll("[data-slide]").forEach((btn) => {
        btn.addEventListener("click", () => {
          bannerIdx = Number(btn.getAttribute("data-slide"));
          updateBannerSlide();
        });
      });
    } else {
      bSec.hidden = true;
    }

    // About
    const purposeEl = document.getElementById("about-purpose");
    const mission = pick(p.mission);
    const vision = pick(p.vision);
    purposeEl.innerHTML =
      (mission ? `<div><h2>${esc(t["about.mission"])}</h2><p>${esc(mission)}</p></div>` : "") +
      (vision ? `<div><h2>${esc(t["about.vision"])}</h2><p>${esc(vision)}</p></div>` : "");
    const bioWrap = document.getElementById("about-bio-wrap");
    const bioText = pick(p.biography);
    if (bioText) {
      document.getElementById("about-bio").innerHTML = renderMarkdown(bioText);
      bioWrap.hidden = false;
    } else {
      bioWrap.hidden = true;
    }

    // News
    const newsEl = document.getElementById("news-container");
    if (DATA.posts.length > 0) {
      const [lead, ...rest] = DATA.posts;
      const leadHtml = `
        <article class="lead">
          ${lead.cover ? `<img src="${lead.cover.src}" alt="${esc(altText(lead.cover))}" />` : ""}
          <h3><button type="button" class="post-trigger" data-post="0">${esc(pick(lead.title))}</button></h3>
          <p>${esc(pick(lead.summary))}</p>
          <button type="button" class="read-more" data-post="0">${esc(t["news.read"])}</button>
        </article>`;
      const diaryHtml = rest.map((post, idx) => {
        const dp = dateParts(post.published_at);
        return `
          <article class="entry">
            <time class="entry-date">
              <span class="entry-day">${esc(dp.day)}</span>
              <span>${esc(dp.month)}</span>
              <span>${esc(dp.year)}</span>
            </time>
            <div class="entry-body">
              ${pick(post.location) ? `<p class="entry-meta">${esc(pick(post.location))}</p>` : ""}
              <h3><button type="button" class="post-trigger" data-post="${idx + 1}">${esc(pick(post.title))}</button></h3>
              ${pick(post.summary) ? `<p>${esc(pick(post.summary))}</p>` : ""}
            </div>
          </article>`;
      }).join("");
      newsEl.innerHTML = leadHtml + `<div class="diary">${diaryHtml}</div>`;
      newsEl.querySelectorAll("[data-post]").forEach((btn) => {
        btn.addEventListener("click", () => openPost(Number(btn.getAttribute("data-post"))));
      });
    }

    // Gallery — render all albums and all photos directly on the page
    const galEl = document.getElementById("gallery-grid");
    galEl.className = "";
    galEl.innerHTML = DATA.albums.map((a, aIdx) => {
      const photos = a.photos.length > 0
        ? a.photos
        : (a.cover ? [{ caption: a.title, image: a.cover }] : []);
      const desc = pick(a.description);
      return `
        <div class="album-group">
          <div class="album-group-head">
            <h3>${esc(pick(a.title))}</h3>
            ${desc ? `<p class="album-group-desc">${esc(desc)}</p>` : ""}
          </div>
          <ul class="photos">
            ${photos.map((ph, pIdx) => `
              <li>
                <button type="button" data-album="${aIdx}" data-photo="${pIdx}">
                  ${ph.image ? `<img src="${ph.image.src}" alt="${esc(altText(ph.image))}" loading="lazy" />` : ""}
                </button>
                ${pick(ph.caption) ? `<p>${esc(pick(ph.caption))}</p>` : ""}
              </li>
            `).join("")}
          </ul>
        </div>
      `;
    }).join("");
    galEl.querySelectorAll("[data-album]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openAlbum(Number(btn.getAttribute("data-album")), Number(btn.getAttribute("data-photo") || 0));
      });
    });

    // Reach + Contact Details + Footer
    const reachList = document.getElementById("reach-links");
    const contactDetails = document.getElementById("contact-details");
    const footerContact = document.getElementById("footer-contact");
    const cleanPhone = s.phone ? s.phone.replace(/[^+\d]/g, "") : "";

    reachList.innerHTML = [
      s.phone ? `<li><span>${esc(t["contact.phone"])}</span><a href="tel:${cleanPhone}">${esc(s.phone)}</a></li>` : "",
      s.whatsapp ? `<li><span>${esc(t["contact.whatsapp"])}</span><a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener noreferrer">${esc(t["contact.whatsappAction"])}</a></li>` : "",
      s.email ? `<li><span>${esc(t["contact.email"])}</span><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : "",
    ].join("");

    contactDetails.innerHTML = [
      s.phone ? `<div><dt>${esc(t["contact.phone"])}</dt><dd><a href="tel:${cleanPhone}">${esc(s.phone)}</a></dd></div>` : "",
      s.whatsapp ? `<div><dt>${esc(t["contact.whatsapp"])}</dt><dd><a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener noreferrer">${esc(t["contact.whatsappAction"])}</a></dd></div>` : "",
      s.email ? `<div><dt>${esc(t["contact.email"])}</dt><dd><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd></div>` : "",
      pick(s.address) ? `<div><dt>${esc(t["contact.address"])}</dt><dd><address>${esc(pick(s.address))}</address></dd></div>` : "",
      pick(s.office_hours) ? `<div><dt>${esc(t["contact.hours"])}</dt><dd>${esc(pick(s.office_hours))}</dd></div>` : "",
    ].join("");

    footerContact.innerHTML = [
      s.phone ? `<li><a href="tel:${cleanPhone}">${esc(s.phone)}</a></li>` : "",
      s.whatsapp ? `<li><a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener noreferrer">${esc(t["contact.whatsapp"])}</a></li>` : "",
      s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : "",
    ].join("");

    document.getElementById("footer-name").textContent = pick(s.site_name);
    document.getElementById("footer-tagline").textContent = pick(s.tagline);
    document.getElementById("footer-address").textContent = pick(s.address);
    document.getElementById("footer-copy").textContent = `© ${new Date().getFullYear()} ${pick(s.site_name)}. ${t["footer.rights"]}`;

    const socials = [
      ["Facebook", s.facebook_url],
      ["X", s.x_url],
      ["Instagram", s.instagram_url],
      ["YouTube", s.youtube_url],
    ].filter(([, url]) => url);
    const sw = document.getElementById("footer-social-wrap");
    if (socials.length > 0) {
      document.getElementById("footer-social").innerHTML = socials.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${n}</a></li>`).join("");
      sw.hidden = false;
    } else {
      sw.hidden = true;
    }
  }

  function updateBannerSlide() {
    const slides = document.querySelectorAll("#banner-stage .stage-slide");
    const dots = document.querySelectorAll("#banner-stage .stage-dots button");
    slides.forEach((el, i) => el.classList.toggle("stage-current", i === bannerIdx));
    dots.forEach((el, i) => el.setAttribute("aria-current", String(i === bannerIdx)));
  }

  function openPost(index) {
    const post = DATA.posts[index];
    if (!post) return;
    const modal = document.getElementById("post-modal");
    document.getElementById("post-modal-title").textContent = pick(post.title);
    document.getElementById("post-modal-meta").textContent = [fmtDate(post.published_at), pick(post.location)].filter(Boolean).join(" • ");
    const img = document.getElementById("post-modal-img");
    if (post.cover) {
      img.src = post.cover.src;
      img.alt = altText(post.cover);
      img.hidden = false;
    } else {
      img.hidden = true;
    }
    const body = pick(post.body) || pick(post.summary);
    document.getElementById("post-modal-body").innerHTML = renderMarkdown(body);
    modal.showModal();
  }

  function openAlbum(index, photoIndex = 0) {
    const album = DATA.albums[index];
    if (!album) return;
    const photos = album.photos.length > 0
      ? album.photos
      : (album.cover ? [{ caption: album.title, image: album.cover }] : []);
    if (photos.length === 0) return;
    lbPhotos = photos;
    lbIdx = photoIndex;
    showLightboxPhoto();
    document.getElementById("lightbox").showModal();
  }

  function showLightboxPhoto() {
    const ph = lbPhotos[lbIdx];
    if (!ph) return;
    const img = document.getElementById("lb-img");
    img.src = ph.image ? ph.image.src : "";
    img.alt = altText(ph.image);
    document.getElementById("lb-caption").textContent = pick(ph.caption);
    document.getElementById("lb-counter").textContent = `${lbIdx + 1} / ${lbPhotos.length}`;
  }

  // Event listeners
  document.getElementById("lang-toggle").addEventListener("click", () => {
    lang = lang === "en" ? "hi" : "en";
    render();
  });

  const menuBtn = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("nav-open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      nav.classList.remove("nav-open");
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });

  document.getElementById("post-modal-close").addEventListener("click", () => document.getElementById("post-modal").close());
  document.getElementById("post-modal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });

  document.getElementById("lb-close").addEventListener("click", () => document.getElementById("lightbox").close());
  document.getElementById("lb-prev").addEventListener("click", () => {
    lbIdx = (lbIdx - 1 + lbPhotos.length) % lbPhotos.length;
    showLightboxPhoto();
  });
  document.getElementById("lb-next").addEventListener("click", () => {
    lbIdx = (lbIdx + 1) % lbPhotos.length;
    showLightboxPhoto();
  });

  // Contact form: sends directly to email via FormSubmit, with WhatsApp / mailto fallback
  const form = document.getElementById("contact-form");
  const formDone = document.getElementById("form-done");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get("name") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const subject = String(fd.get("subject") || "").trim();
    const message = String(fd.get("message") || "").trim();
    const errEl = document.getElementById("form-error");
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!email && !phone) {
      errEl.textContent = I18N[lang]["contact.contactHint"];
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;

    const text = `Name: ${name}\n${phone ? `Phone: ${phone}\n` : ""}${email ? `Email: ${email}\n` : ""}Subject: ${subject}\n\n${message}`;
    const waLink = document.getElementById("form-wa-link");
    const mailLink = document.getElementById("form-mail-link");
    if (DATA.settings.whatsapp) {
      waLink.href = `https://wa.me/${DATA.settings.whatsapp}?text=${encodeURIComponent(text)}`;
      waLink.hidden = false;
    }
    if (DATA.settings.email) {
      mailLink.href = `mailto:${DATA.settings.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = I18N[lang]["contact.sending"];

    let sentOk = false;
    if (DATA.settings.email) {
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(DATA.settings.email)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name,
            email: email || "Not provided",
            phone: phone || "Not provided",
            _subject: subject,
            message,
          }),
        });
        sentOk = res.ok;
      } catch {
        sentOk = false;
      }
    }

    submitBtn.disabled = false;
    submitBtn.textContent = I18N[lang]["contact.send"];
    mailLink.hidden = sentOk || !DATA.settings.email;
    document.getElementById("form-done-body").textContent = sentOk
      ? I18N[lang]["contact.sentBody"]
      : I18N[lang]["contact.sentFallback"];
    form.hidden = true;
    formDone.hidden = false;
  });

  document.getElementById("form-reset").addEventListener("click", () => {
    form.reset();
    formDone.hidden = true;
    form.hidden = false;
  });

  // Auto-advance banners
  if (DATA.banners.length > 1) {
    bannerTimer = setInterval(() => {
      bannerIdx = (bannerIdx + 1) % DATA.banners.length;
      updateBannerSlide();
    }, 6000);
  }

  render();
})();

