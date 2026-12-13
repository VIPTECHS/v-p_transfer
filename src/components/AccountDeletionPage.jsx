import { useEffect, useState } from "react";
import { EMAIL } from "../data/content";
import { submitEnquiry } from "../api/enquiry";
import { useI18n } from "../i18n/I18nContext";
import { localizePath } from "../i18n/locale";
import { absoluteUrl, applyPageSeo, buildAlternates } from "../i18n/seo";

// Public account deletion page linked from the Google Play Data safety form.
// Google requires it to name the app and developer, explain how to request
// deletion, and say which data is deleted or kept and for how long.
export const ACCOUNT_DELETION_PATH = "/account-deletion";

const APP_NAME = "Vip Transfer";
const APP_PACKAGE = "com.viptransfernew.viptransfer";
const DEVELOPER = "Viptransfer Tur. Paz. Ltd. Şti.";

const COPY = {
  tr: {
    eyebrow: "Gizlilik",
    title: "Hesap ve veri silme talebi",
    seoTitle: "Hesap Silme Talebi",
    intro: `Bu sayfa, ${DEVELOPER} tarafından yayımlanan ${APP_NAME} mobil uygulaması (${APP_PACKAGE}) ve viptransfer.com için hesabınızı ve kişisel verilerinizi silme talebinde bulunmanızı sağlar.`,
    sections: [
      {
        heading: "Silme talebi nasıl yapılır?",
        steps: [
          "Aşağıdaki formu, uygulamaya kayıt olurken kullandığınız e-posta adresiyle doldurun. Dilerseniz aynı bilgileri “Hesap silme talebi” konusuyla " + EMAIL + " adresine de gönderebilirsiniz.",
          "Talebin hesap sahibinden geldiğini doğrulamak için kayıtlı e-posta adresinize veya telefonunuza ulaşırız.",
          "Doğrulamadan sonra hesabınız ve aşağıda belirtilen veriler en geç 30 gün içinde silinir; işlem tamamlandığında size e-postayla bilgi verilir.",
        ],
      },
      {
        heading: "Silinen veriler",
        paragraphs: [
          "Hesap profiliniz (ad soyad, e-posta adresi, telefon numarası), giriş bilgileriniz, kayıtlı tercihleriniz ve cihaz bildirim kayıtlarınız kalıcı olarak silinir.",
        ],
      },
      {
        heading: "Saklanan veriler ve süreleri",
        paragraphs: [
          "Tamamlanmış rezervasyonlara ait fatura ve ödeme kayıtları, Türk Ticaret Kanunu ve vergi mevzuatı gereği yasal saklama süresi (en fazla 10 yıl) boyunca saklanır ve bu sürenin sonunda silinir. Bu kayıtlar pazarlama amacıyla kullanılmaz. Kimliğinizi belirlemeyen anonim istatistikler saklanabilir.",
        ],
      },
      {
        heading: "Hesabı kapatmadan veri silme",
        paragraphs: [
          "Hesabınızı kapatmadan yalnızca belirli verilerinizin silinmesini istiyorsanız formda “Yalnızca belirli verilerin silinmesi” seçeneğini işaretleyip hangi verileri kastettiğinizi yazın.",
        ],
      },
    ],
    formTitle: "Silme talep formu",
    name: "Ad soyad",
    email: "Hesapta kayıtlı e-posta adresi",
    phone: "Hesapta kayıtlı telefon (isteğe bağlı)",
    scope: "Talep türü",
    scopeFull: "Hesabımın ve tüm verilerimin silinmesi",
    scopePartial: "Yalnızca belirli verilerin silinmesi",
    details: "Açıklama (isteğe bağlı)",
    detailsPlaceholder: "Silinmesini istediğiniz veriler veya eklemek istedikleriniz",
    confirm: "Bu talebin bana ait hesap için olduğunu ve silinen verilerin geri getirilemeyeceğini anlıyorum.",
    submit: "Silme talebini gönder",
    sending: "Gönderiliyor...",
    success: "Talebiniz alındı. Doğrulama için kayıtlı e-posta adresinize ulaşacağız; silme işlemi en geç 30 gün içinde tamamlanır.",
    error: `Talebiniz gönderilemedi. Lütfen “Hesap silme talebi” konusuyla ${EMAIL} adresine yazın.`,
    privacyLead: "Verilerinizi nasıl işlediğimizi",
    privacyLink: "Gizlilik Politikası",
    privacyTail: "sayfasında bulabilirsiniz.",
  },
  en: {
    eyebrow: "Privacy",
    title: "Account and data deletion",
    seoTitle: "Delete Your Account",
    intro: `Use this page to request deletion of your account and personal data for the ${APP_NAME} mobile app (${APP_PACKAGE}), published by ${DEVELOPER}, and for viptransfer.com.`,
    sections: [
      {
        heading: "How to request deletion",
        steps: [
          `Fill in the form below with the email address you used to sign up in the app. You can also send the same details to ${EMAIL} with the subject “Account deletion request”.`,
          "We contact you on your registered email address or phone number to confirm that the request comes from the account holder.",
          "Once confirmed, your account and the data listed below are deleted within 30 days, and we email you when it is done.",
        ],
      },
      {
        heading: "Data that is deleted",
        paragraphs: [
          "Your account profile (full name, email address, phone number), your sign-in details, saved preferences and device notification tokens are permanently deleted.",
        ],
      },
      {
        heading: "Data we keep, and for how long",
        paragraphs: [
          "Invoices and payment records for completed bookings are kept for the retention period required by Turkish commercial and tax law (up to 10 years) and deleted at the end of it. They are not used for marketing. Anonymous statistics that cannot identify you may be kept.",
        ],
      },
      {
        heading: "Deleting data without closing your account",
        paragraphs: [
          "To have only some of your data deleted while keeping your account, choose “Delete specific data only” in the form and tell us which data you mean.",
        ],
      },
    ],
    formTitle: "Deletion request form",
    name: "Full name",
    email: "Email address registered to the account",
    phone: "Phone registered to the account (optional)",
    scope: "Request type",
    scopeFull: "Delete my account and all my data",
    scopePartial: "Delete specific data only",
    details: "Details (optional)",
    detailsPlaceholder: "Which data you want deleted, or anything else we should know",
    confirm: "I confirm this request is for my own account and understand that deleted data cannot be recovered.",
    submit: "Send deletion request",
    sending: "Sending...",
    success: "We have received your request. We will contact you on your registered email to confirm it; deletion is completed within 30 days.",
    error: `Your request could not be sent. Please email ${EMAIL} with the subject “Account deletion request”.`,
    privacyLead: "You can read how we process your data in our",
    privacyLink: "Privacy Policy",
    privacyTail: ".",
  },
  de: {
    eyebrow: "Datenschutz",
    title: "Konto- und Datenlöschung",
    seoTitle: "Konto löschen",
    intro: `Auf dieser Seite können Sie die Löschung Ihres Kontos und Ihrer personenbezogenen Daten für die mobile App ${APP_NAME} (${APP_PACKAGE}) von ${DEVELOPER} sowie für viptransfer.com beantragen.`,
    sections: [
      {
        heading: "So beantragen Sie die Löschung",
        steps: [
          `Füllen Sie das Formular unten mit der E-Mail-Adresse aus, mit der Sie sich in der App registriert haben. Sie können dieselben Angaben auch mit dem Betreff „Antrag auf Kontolöschung“ an ${EMAIL} senden.`,
          "Wir kontaktieren Sie über Ihre registrierte E-Mail-Adresse oder Telefonnummer, um zu bestätigen, dass der Antrag vom Kontoinhaber stammt.",
          "Nach der Bestätigung werden Ihr Konto und die unten genannten Daten innerhalb von 30 Tagen gelöscht. Wir informieren Sie per E-Mail, sobald dies erledigt ist.",
        ],
      },
      {
        heading: "Gelöschte Daten",
        paragraphs: [
          "Ihr Kontoprofil (Name, E-Mail-Adresse, Telefonnummer), Ihre Anmeldedaten, gespeicherte Einstellungen und Benachrichtigungs-Tokens Ihrer Geräte werden dauerhaft gelöscht.",
        ],
      },
      {
        heading: "Aufbewahrte Daten und Fristen",
        paragraphs: [
          "Rechnungen und Zahlungsbelege abgeschlossener Buchungen werden für die nach türkischem Handels- und Steuerrecht vorgeschriebene Frist (bis zu 10 Jahre) aufbewahrt und danach gelöscht. Sie werden nicht für Marketing verwendet. Anonyme Statistiken, die keinen Rückschluss auf Sie zulassen, können erhalten bleiben.",
        ],
      },
      {
        heading: "Daten löschen, ohne das Konto zu schließen",
        paragraphs: [
          "Wenn nur bestimmte Daten gelöscht werden sollen und Ihr Konto bestehen bleibt, wählen Sie im Formular „Nur bestimmte Daten löschen“ und beschreiben Sie, welche Daten gemeint sind.",
        ],
      },
    ],
    formTitle: "Löschantrag",
    name: "Vollständiger Name",
    email: "Im Konto registrierte E-Mail-Adresse",
    phone: "Im Konto registrierte Telefonnummer (optional)",
    scope: "Art des Antrags",
    scopeFull: "Mein Konto und alle meine Daten löschen",
    scopePartial: "Nur bestimmte Daten löschen",
    details: "Details (optional)",
    detailsPlaceholder: "Welche Daten gelöscht werden sollen oder weitere Hinweise",
    confirm: "Ich bestätige, dass dieser Antrag mein eigenes Konto betrifft, und verstehe, dass gelöschte Daten nicht wiederhergestellt werden können.",
    submit: "Löschantrag senden",
    sending: "Wird gesendet...",
    success: "Ihr Antrag ist eingegangen. Wir kontaktieren Sie zur Bestätigung über Ihre registrierte E-Mail-Adresse; die Löschung erfolgt innerhalb von 30 Tagen.",
    error: `Ihr Antrag konnte nicht gesendet werden. Bitte schreiben Sie an ${EMAIL} mit dem Betreff „Antrag auf Kontolöschung“.`,
    privacyLead: "Wie wir Ihre Daten verarbeiten, lesen Sie in unserer",
    privacyLink: "Datenschutzerklärung",
    privacyTail: ".",
  },
};

const EMPTY = { name: "", email: "", phone: "", scope: "full", details: "", confirm: false, website: "" };

function buildMessage(values, lang) {
  return [
    "[ACCOUNT DELETION REQUEST / HESAP SİLME TALEBİ]",
    `App: ${APP_NAME} (${APP_PACKAGE})`,
    `Scope: ${values.scope === "full" ? "Full account and data deletion" : "Specific data only"}`,
    `Account email: ${values.email.trim()}`,
    `Account phone: ${values.phone.trim() || "-"}`,
    `Details: ${values.details.trim() || "-"}`,
    `Page language: ${lang}`,
  ].join("\n");
}

export default function AccountDeletionPage({ navigate }) {
  const { t, lang } = useI18n();
  const c = COPY[lang] || COPY.en;
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const pathFor = (l) => localizePath(ACCOUNT_DELETION_PATH, l);
    applyPageSeo({
      title: `${c.seoTitle} | VIP Transfer`,
      description: c.intro,
      canonical: absoluteUrl(pathFor(lang)),
      alternates: buildAlternates(pathFor),
    });
  }, [c, lang]);

  const update = (event) => {
    const { name, type, value, checked } = event.target;
    setValues((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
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
        message: buildMessage(values, lang),
        website: values.website,
      });
      setStatus("sent");
      setValues(EMPTY);
    } catch {
      setStatus("error");
    }
  };

  const privacyHref = localizePath("/privacy-policy", lang);

  return (
    <article className="blogpost sitepage account-deletion-page">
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

        {c.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.steps && (
              <ol className="account-deletion-steps">
                {section.steps.map((step) => <li key={step.slice(0, 40)}>{step}</li>)}
              </ol>
            )}
            {section.paragraphs?.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
          </section>
        ))}

        <section id="request" className="account-deletion-form-section">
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
                <label>
                  <span>{c.scope} *</span>
                  <select name="scope" value={values.scope} onChange={update} required>
                    <option value="full">{c.scopeFull}</option>
                    <option value="partial">{c.scopePartial}</option>
                  </select>
                </label>
                <label className="partner-application-field--wide">
                  <span>{c.details}</span>
                  <textarea name="details" value={values.details} onChange={update} maxLength={2000} rows={3} placeholder={c.detailsPlaceholder} />
                </label>
              </div>

              <div className="partner-application-honeypot" aria-hidden="true">
                <label>Website<input name="website" value={values.website} onChange={update} tabIndex={-1} autoComplete="off" /></label>
              </div>

              <label className="partner-application-consent">
                <input name="confirm" type="checkbox" checked={values.confirm} onChange={update} required />
                <span>{c.confirm}</span>
              </label>

              {status === "error" && <p className="partner-application-error" role="alert">{c.error}</p>}
              <button className="btn btn-gold partner-application-submit" type="submit" disabled={status === "sending"}>
                {status === "sending" ? c.sending : c.submit}
              </button>
            </form>
          )}
        </section>

        <p className="account-deletion-note">
          {c.privacyLead}{" "}
          <a href={privacyHref} onClick={(event) => { event.preventDefault(); navigate(privacyHref); }}>{c.privacyLink}</a>
          {c.privacyTail === "." ? "." : ` ${c.privacyTail}`}
        </p>
      </div>
    </article>
  );
}
