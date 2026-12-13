import { useEffect, useState } from "react";
import Contact from "./Contact";
import { EMAIL, PHONE, PHONE_DISPLAY, WHATSAPP_URL } from "../data/content";
import { submitEnquiry } from "../api/enquiry";
import { useI18n } from "../i18n/I18nContext";
import { localizePath } from "../i18n/locale";
import { absoluteUrl, applyPageSeo, buildAlternates, removeJsonLd, upsertJsonLd } from "../i18n/seo";
import { ACCOUNT_DELETION_PATH } from "./AccountDeletionPage";

// Dedicated, publicly reachable contact page (/contact). Google Play reviews
// require a standalone page with the company's contact details; the homepage
// #contact section alone does not count.
export const CONTACT_PATH = "/contact";

const COMPANY = "Viptransfer Tur. Paz. Ltd. Şti.";

const COPY = {
  tr: {
    eyebrow: "Kurumsal",
    title: "İletişim",
    seoTitle: "İletişim",
    intro: "Rezervasyon, fiyat veya mevcut bir transferiniz hakkında sorularınız için ekibimize 7/24 ulaşabilirsiniz. Aşağıda şirket bilgilerimizi, ofis adreslerimizi ve iletişim formunu bulabilirsiniz.",
    companyTitle: "Şirket bilgileri",
    companyLabel: "Şirket",
    operationsLabel: "Türkiye operasyonları",
    hqLabel: "Merkez ofis",
    phoneLabel: "Telefon",
    emailLabel: "E-posta",
    whatsappLabel: "WhatsApp",
    hoursLabel: "Çalışma saatleri",
    hours: "7 gün 24 saat",
    formTitle: "Bize yazın",
    name: "Ad soyad",
    email: "E-posta adresi",
    phone: "Telefon (isteğe bağlı)",
    message: "Mesajınız",
    submit: "Gönder",
    sending: "Gönderiliyor...",
    success: "Teşekkürler. Ekibimiz 24 saat içinde yanıt verecektir.",
    error: `Mesajınız gönderilemedi. Lütfen doğrudan ${EMAIL} adresine yazın.`,
    deletionLead: "Vip Transfer uygulamasındaki hesabınızı silmek mi istiyorsunuz?",
    deletionLink: "Hesap silme talebi",
  },
  en: {
    eyebrow: "Corporate",
    title: "Contact us",
    seoTitle: "Contact Us",
    intro: "Our team is available 24/7 for bookings, quotes or questions about an existing transfer. Below you will find our company details, office addresses and a contact form.",
    companyTitle: "Company details",
    companyLabel: "Company",
    operationsLabel: "Turkey operations",
    hqLabel: "Head office",
    phoneLabel: "Phone",
    emailLabel: "Email",
    whatsappLabel: "WhatsApp",
    hoursLabel: "Opening hours",
    hours: "24 hours a day, 7 days a week",
    formTitle: "Send us a message",
    name: "Full name",
    email: "Email address",
    phone: "Phone (optional)",
    message: "Your message",
    submit: "Send message",
    sending: "Sending...",
    success: "Thank you. Our team will respond within 24 hours.",
    error: `Unable to send your message. Please email ${EMAIL} directly.`,
    deletionLead: "Want to delete your Vip Transfer app account?",
    deletionLink: "Request account deletion",
  },
  de: {
    eyebrow: "Unternehmen",
    title: "Kontakt",
    seoTitle: "Kontakt",
    intro: "Unser Team ist rund um die Uhr für Buchungen, Angebote oder Fragen zu einem bestehenden Transfer erreichbar. Unten finden Sie unsere Unternehmensdaten, Büroadressen und ein Kontaktformular.",
    companyTitle: "Unternehmensdaten",
    companyLabel: "Unternehmen",
    operationsLabel: "Betrieb in der Türkei",
    hqLabel: "Hauptsitz",
    phoneLabel: "Telefon",
    emailLabel: "E-Mail",
    whatsappLabel: "WhatsApp",
    hoursLabel: "Erreichbarkeit",
    hours: "24 Stunden am Tag, 7 Tage die Woche",
    formTitle: "Schreiben Sie uns",
    name: "Vollständiger Name",
    email: "E-Mail-Adresse",
    phone: "Telefon (optional)",
    message: "Ihre Nachricht",
    submit: "Nachricht senden",
    sending: "Wird gesendet...",
    success: "Vielen Dank. Unser Team antwortet innerhalb von 24 Stunden.",
    error: `Ihre Nachricht konnte nicht gesendet werden. Bitte schreiben Sie direkt an ${EMAIL}.`,
    deletionLead: "Möchten Sie Ihr Konto in der Vip Transfer App löschen?",
    deletionLink: "Kontolöschung beantragen",
  },
};

const EMPTY = { name: "", email: "", phone: "", message: "", website: "" };

export default function ContactPage({ navigate }) {
  const { t, lang } = useI18n();
  const c = COPY[lang] || COPY.en;
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const pathFor = (l) => localizePath(CONTACT_PATH, l);
    const url = absoluteUrl(pathFor(lang));
    applyPageSeo({
      title: `${c.seoTitle} | VIP Transfer`,
      description: c.intro,
      canonical: url,
      alternates: buildAlternates(pathFor),
    });
    upsertJsonLd("ld-contact", {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      url,
      name: c.title,
      mainEntity: {
        "@type": "Organization",
        "@id": "https://viptransfer.com/#organization",
        name: "VIPTransfer.com",
        legalName: COMPANY,
        url: "https://viptransfer.com/",
        email: EMAIL,
        telephone: PHONE,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: PHONE,
          email: EMAIL,
          availableLanguage: ["Turkish", "English", "German"],
          hoursAvailable: {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            opens: "00:00",
            closes: "23:59",
          },
        },
      },
    });
    return () => removeJsonLd("ld-contact");
  }, [c, lang]);

  const update = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      await submitEnquiry({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        message: values.message.trim(),
        website: values.website,
      });
      setStatus("sent");
      setValues(EMPTY);
    } catch {
      setStatus("error");
    }
  };

  const deletionHref = localizePath(ACCOUNT_DELETION_PATH, lang);

  return (
    <>
      <article className="blogpost sitepage contact-page">
        <header className="sitepage-hero">
          <div className="sitepage-hero-inner">
            <button type="button" className="blogpost-back" onClick={() => navigate(localizePath("/", lang))}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
              {t("footer.back")}
            </button>
            <span className="sitepage-eyebrow">{c.eyebrow}</span>
            <h1 className="blogpost-title">{c.title}</h1>
          </div>
        </header>

        <div className="blogpost-inner">
          <p className="blogpost-lead">{c.intro}</p>

          <section>
            <h2>{c.companyTitle}</h2>
            <dl className="contact-page-details">
              <dt>{c.companyLabel}</dt>
              <dd>{COMPANY}</dd>
              <dt>{c.operationsLabel}</dt>
              <dd>{t("contact.offices.istanbul.company")}</dd>
              <dt>{c.hqLabel}</dt>
              <dd><address>{t("contact.offices.istanbul.address")}</address></dd>
              <dt>{c.phoneLabel}</dt>
              <dd><a href={`tel:${PHONE}`}>{PHONE_DISPLAY}</a></dd>
              <dt>{c.emailLabel}</dt>
              <dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd>
              <dt>{c.whatsappLabel}</dt>
              <dd><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{PHONE_DISPLAY}</a></dd>
              <dt>{c.hoursLabel}</dt>
              <dd>{c.hours}</dd>
            </dl>
          </section>

          <section>
            <h2>{c.formTitle}</h2>
            {status === "sent" ? (
              <div className="partner-application-success" role="status" aria-live="polite">
                <span className="partner-application-success__mark" aria-hidden="true">✓</span>
                <p>{c.success}</p>
              </div>
            ) : (
              <form className="partner-application-form" onSubmit={submit}>
                <div className="partner-application-fields">
                  <label>
                    <span>{c.name} *</span>
                    <input name="name" value={values.name} onChange={update} minLength={2} maxLength={120} autoComplete="name" required />
                  </label>
                  <label>
                    <span>{c.email} *</span>
                    <input name="email" type="email" value={values.email} onChange={update} maxLength={254} autoComplete="email" required />
                  </label>
                  <label>
                    <span>{c.phone}</span>
                    <input name="phone" type="tel" value={values.phone} onChange={update} maxLength={30} autoComplete="tel" />
                  </label>
                  <label className="partner-application-field--wide">
                    <span>{c.message} *</span>
                    <textarea name="message" value={values.message} onChange={update} minLength={5} maxLength={3000} rows={4} required />
                  </label>
                </div>
                <div className="partner-application-honeypot" aria-hidden="true">
                  <label>Website<input name="website" value={values.website} onChange={update} tabIndex={-1} autoComplete="off" /></label>
                </div>
                {status === "error" && <p className="partner-application-error" role="alert">{c.error}</p>}
                <button className="btn btn-gold partner-application-submit" type="submit" disabled={status === "sending"}>
                  {status === "sending" ? c.sending : c.submit}
                </button>
              </form>
            )}
          </section>

          <p className="account-deletion-note">
            {c.deletionLead}{" "}
            <a href={deletionHref} onClick={(event) => { event.preventDefault(); navigate(deletionHref); }}>{c.deletionLink}</a>
          </p>
        </div>
      </article>

      <Contact />
    </>
  );
}
