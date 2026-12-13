import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import WhatsAppCTA from "./components/WhatsAppCTA";
import BlogPost from "./components/BlogPost";
import LandingPage from "./components/LandingPage";
import SitePage from "./components/SitePage";
import CustomPage from "./components/CustomPage";
import MediaPage from "./components/MediaPage";
import FAQPage from "./components/FAQPage";
import ExperiencePage from "./components/ExperiencePage";
import PartnerApplicationPage from "./components/PartnerApplicationPage";
import TransporterApplicationPage from "./components/TransporterApplicationPage";
import ContactPage, { CONTACT_PATH } from "./components/ContactPage";
import AccountDeletionPage, { ACCOUNT_DELETION_PATH } from "./components/AccountDeletionPage";
import { getLandingPage } from "./data/landingPages";
import { getSitePage } from "./data/sitePages";
import { LANG_PREFIX_RE } from "./i18n/locale";
import { fromPickupISO, toPickupISO } from "./utils/datetime";
import { useI18n } from "./i18n/I18nContext";
import { applyHomeSeo } from "./i18n/seo";
import ReferenceHome from "./components/ReferenceHome";

const BookingWizard = lazy(() => import("./components/booking/BookingWizard"));

function HomeSeo() {
  const { lang } = useI18n();
  useEffect(() => {
    applyHomeSeo(lang);
  }, [lang]);
  return null;
}

function parseRoute(pathname) {
  const clean = pathname.replace(LANG_PREFIX_RE, "");

  const blogMatch = clean.match(/^\/blog\/([^/]+)\/?$/);
  if (blogMatch) return { type: "post", slug: decodeURIComponent(blogMatch[1]) };

  const slug = clean.replace(/^\//, "").replace(/\/$/, "");

  if (clean === "/deneyim") return { type: "experience" };

  if (clean === "/medyada-biz") return { type: "media" };

  if (clean === "/yardim") return { type: "faq" };

  if (clean === "/partner-application") return { type: "partner-application" };
  if (clean === "/transporter-application") return { type: "transporter-application" };

  if (clean === CONTACT_PATH || clean === `${CONTACT_PATH}/`) return { type: "contact" };
  if (clean === ACCOUNT_DELETION_PATH || clean === `${ACCOUNT_DELETION_PATH}/`) return { type: "account-deletion" };

  const landing = getLandingPage(slug);
  if (landing) return { type: "landing", page: landing };

  const sitePage = getSitePage(slug);
  if (sitePage) return { type: "page", slug: sitePage.slug };

  // Single-segment unknown slug → try a DB-backed custom page.
  if (slug && /^[a-z0-9-]+$/i.test(slug)) {
    return { type: "custom", slug };
  }

  // Bilinmeyen çok segmentli yol: ana sayfa yerine 404 görünümü.
  if (slug) return { type: "custom", slug: "not-found" };

  return { type: "home" };
}

function parseBookingFromUrl() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get("book") !== "1") return null;

  const BOOKING_TYPES = ["transfer", "chauffeur", "hourly", "group", "events"];
  const type = params.get("type");
  const data = {
    type: BOOKING_TYPES.includes(type) ? type : "transfer",
  };
  // Dış sitelerden (ör. F1 Istanbul Transfer) gelen yolcu/bagaj/gidiş-dönüş bilgisi.
  const maxPassengers = data.type === "group" ? 50 : 16;
  const passengers = Math.round(Number(params.get("passengers")));
  if (Number.isFinite(passengers) && passengers >= 1) {
    data.passengers = Math.min(maxPassengers, passengers);
  }
  const luggage = Math.round(Number(params.get("luggage")));
  if (params.has("luggage") && Number.isFinite(luggage) && luggage >= 0) {
    data.luggage = Math.min(50, luggage);
  }
  const roundTrip = params.get("roundTrip");
  if (roundTrip === "1" || roundTrip === "true") data.roundTrip = true;
  // Links from other sites may omit or garble pickupAt; an invalid date used to
  // crash the booking summary and leave a blank page.
  data.pickupAt = toPickupISO(fromPickupISO(params.get("pickupAt")));
  if (params.get("from")) data.from = params.get("from");
  if (params.get("to")) data.to = params.get("to");
  if (params.get("durationHours")) {
    const h = Number(params.get("durationHours"));
    if (Number.isFinite(h) && h > 0) data.durationHours = h;
  }
  if (params.get("vehicle")) data.vehicle = params.get("vehicle");
  const fromLng = Number(params.get("fromLng"));
  const fromLat = Number(params.get("fromLat"));
  if (params.has("fromLng") && params.has("fromLat") && Number.isFinite(fromLng) && Number.isFinite(fromLat)) {
    data.fromCoords = { lng: fromLng, lat: fromLat };
  }
  const toLng = Number(params.get("toLng"));
  const toLat = Number(params.get("toLat"));
  if (params.has("toLng") && params.has("toLat") && Number.isFinite(toLng) && Number.isFinite(toLat)) {
    data.toCoords = { lng: toLng, lat: toLat };
  }
  if (params.get("source")) data.source = params.get("source");
  return data;
}

export default function App() {
  const [bookingData, setBookingData] = useState(() => parseBookingFromUrl());
  const [route, setRoute] = useState(() =>
    typeof window !== "undefined" ? parseRoute(window.location.pathname) : { type: "home" },
  );

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((path) => {
    window.history.pushState(null, "", path);
    setRoute(parseRoute(path));
    setBookingData(null);
    window.scrollTo(0, 0);
  }, []);

  const startBooking = useCallback(() => {
    setRoute({ type: "home" });
    setBookingData({ type: "transfer" });
    window.scrollTo(0, 0);
  }, []);

  if (route.type === "post") {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <BlogPost slug={route.slug} navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "page") {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <SitePage slug={route.slug} navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "custom") {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <CustomPage slug={route.slug} navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "landing" && !bookingData) {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <LandingPage page={route.page} onSearch={setBookingData} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "contact" || route.type === "account-deletion") {
    const RoutePage = route.type === "contact" ? ContactPage : AccountDeletionPage;
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <RoutePage navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "faq") {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <FAQPage navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "media") {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <MediaPage navigate={navigate} />
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  if (route.type === "partner-application") {
    return <PartnerApplicationPage navigate={navigate} onBook={startBooking} />;
  }

  if (route.type === "transporter-application") {
    return <TransporterApplicationPage navigate={navigate} onBook={startBooking} />;
  }

  if (route.type === "experience") {
    return (
      <div id="top">
        <ExperiencePage onBook={startBooking} />
      </div>
    );
  }

  if (bookingData) {
    return (
      <div id="top">
        <Header isHome={false} navigate={navigate} onBook={startBooking} />
        <Suspense fallback={<div className="bw-page" style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>…</div>}>
          <BookingWizard bookingData={bookingData} onBack={() => setBookingData(null)} />
        </Suspense>
        <Footer navigate={navigate} />
        <WhatsAppCTA />
      </div>
    );
  }

  return (
    <div id="top">
      <HomeSeo />
      <ReferenceHome onSearch={setBookingData} navigate={navigate} />
    </div>
  );
}
