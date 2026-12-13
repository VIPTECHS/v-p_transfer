import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import bookingsRouter from "./routes/bookings.js";
import enquiriesRouter from "./routes/enquiries.js";
import partnerApplicationsRouter from "./routes/partner-applications.js";
import transporterApplicationsRouter from "./routes/transporter-applications.js";
import policyContentRouter from "./routes/policy-content.js";
import blogPostsRouter from "./routes/blog-posts.js";
import statsRouter from "./routes/stats.js";
import driversRouter from "./routes/drivers.js";
import vehiclesRouter from "./routes/vehicles.js";
import operationsRouter from "./routes/operations.js";
import authRouter from "./routes/auth.js";
import countriesRouter from "./routes/countries.js";
import citiesRouter from "./routes/cities.js";
import districtsRouter from "./routes/districts.js";
import locationsRouter from "./routes/locations.js";
import agenciesRouter from "./routes/agencies.js";
import agencyPanelRouter from "./routes/agency-panel.js";
import reservationsRouter from "./routes/reservations.js";
import customersRouter from "./routes/customers.js";
import suppliersRouter from "./routes/suppliers.js";
import paymentsRouter from "./routes/payments.js";
import reportsRouter from "./routes/reports.js";
import flightsRouter from "./routes/flights.js";
import ledgerRouter from "./routes/ledger.js";
import documentsRouter from "./routes/documents.js";
import pagesRouter from "./routes/pages.js";
import aiRouter from "./routes/ai.js";
import prisma from "./lib/prisma.js";
import { renderCustomPageHtml } from "./lib/renderCustomPage.js";
import { populatedSlugs, langPath, resolveByLangSlug } from "./lib/pageSlugs.js";
import { rematchBookingsWithoutCity } from "./lib/cityMatcher.js";
import { ensureMigrations } from "./lib/ensureMigrations.js";
import { rateLimit } from "./middleware/rateLimit.js";
import { requireAdmin, requireAuth, requireRole, validateAuthEnv } from "./middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(__dirname, "prisma", ".env") });

const PORT = process.env.PORT || 3001;
const isProd = process.env.NODE_ENV === "production";

try {
  validateAuthEnv();
} catch (error) {
  console.error("Auth configuration error:", error.message);
  process.exit(1);
}

try {
  ensureMigrations();
} catch (error) {
  console.error("Database migration error:", error);
  process.exit(1);
}

const app = express();
app.set("trust proxy", 1);

// API yanıtları ve panel host'u arama motorlarına kapalı.
app.use((req, res, next) => {
  if (req.path.startsWith("/api") || isAdminHost(req)) {
    res.set("X-Robots-Tag", "noindex, nofollow");
  }
  next();
});

// Tek kanonik adres: www.viptransfer.com -> https://viptransfer.com (path/query korunur).
app.use((req, res, next) => {
  if ((req.hostname || "").toLowerCase() === "www.viptransfer.com") {
    return res.redirect(301, `https://viptransfer.com${req.originalUrl}`);
  }
  next();
});

const legacyLandingRedirects = new Map([
  ["/istanbul-airport-transfer", "/istanbul-airport-vip-transfer"],
  ["/en/istanbul-airport-transfer", "/en/istanbul-airport-vip-transfer"],
  ["/de/istanbul-airport-transfer", "/de/flughafen-istanbul-vip-transfer"],
]);

const legacyWordPressPath = /^\/(?:wp-json|wp-admin|wp-content|wp-includes|xmlrpc\.php|wp-login\.php)(?:\/|$)/i;
const legacyDateArchivePath = /^\/\d{4}\/(?:0?[1-9]|1[0-2])(?:\/(?:0?[1-9]|[12]\d|3[01]))?(?:\/|$)/;

// Retired WordPress endpoints and date archives must remain genuine 404s,
// even if a future static asset or SPA fallback happens to match the path.
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (legacyWordPressPath.test(req.path) || legacyDateArchivePath.test(req.path)) {
    return send404(res);
  }
  next();
});

const apiRoutePrefixes = [
  "/auth", "/bookings", "/enquiries", "/partner-applications",
  "/transporter-applications", "/policy-content", "/blog-posts", "/stats",
  "/drivers", "/vehicles", "/operations", "/countries", "/cities",
  "/districts", "/locations", "/agencies", "/agency", "/reservations",
  "/customers", "/suppliers", "/payments", "/ledger", "/documents",
  "/pages", "/reports", "/flights",
];

app.use((req, res, next) => {
  const pathname = req.path.replace(/\/+$/, "") || "/";
  const destination = legacyLandingRedirects.get(pathname);
  if (!destination) return next();

  const queryIndex = req.originalUrl.indexOf("?");
  const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : "";
  return res.redirect(301, `${destination}${query}`);
});

// Public page URLs use a slashless canonical form. Keep the localized home
// pages (/en/ and /de/) as exceptions because their canonical URLs include a
// trailing slash. Do not normalize API, panel, health, upload, or file paths.
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (isAdminHost(req)) return next();

  const pathname = req.path;
  if (
    pathname === "/" ||
    pathname === "/en/" ||
    pathname === "/de/" ||
    pathname.startsWith("/api/") ||
    pathname === "/api" ||
    apiRoutePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
    pathname.startsWith("/admin/") ||
    pathname === "/admin" ||
    pathname.startsWith("/uploads/") ||
    pathname.startsWith("/health") ||
    path.extname(pathname)
  ) {
    return next();
  }

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (normalizedPath === pathname) return next();

  const queryIndex = req.originalUrl.indexOf("?");
  const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : "";
  return res.redirect(301, `${normalizedPath}${query}`);
});

// Operasyon paneli ve AI sohbet panelinin subdomain'leri. Birden fazla host
// virgülle verilebilir. İkisi de aynı panel bundle'ını (admin.html) servis eder;
// ai.* host'unda panel doğrudan sohbet ekranını açar.
const parseHosts = (value) =>
  value
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
const adminHosts = parseHosts(process.env.ADMIN_HOST || "operasyon.viptransfer.com");
const aiHosts = parseHosts(process.env.AI_HOST || "ai.viptransfer.com");

const corsOrigins = (process.env.CORS_ORIGIN || "https://viptransfer.com")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Panel host'larından gelen istekler (Origin başlığı) CORS_ORIGIN'e ayrıca
// yazılmadan da kabul edilir.
for (const host of [...adminHosts, ...aiHosts]) {
  if (!corsOrigins.includes(`https://${host}`)) corsOrigins.push(`https://${host}`);
}

if (!isProd) {
  corsOrigins.push(
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
  );
}

if (process.env.RENDER_EXTERNAL_URL) {
  corsOrigins.push(process.env.RENDER_EXTERNAL_URL.replace(/\/$/, ""));
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (corsOrigins.includes(origin)) return true;
  // Render preview: static site + API on different *.onrender.com hosts
  if (isProd && /^https:\/\/[\w-]+\.onrender\.com$/.test(origin)) return true;
  return false;
}

app.use(
  helmet({
    contentSecurityPolicy: isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            // Cloudflare Web Analytics beacon is injected automatically when
            // the site is served through Cloudflare. Whitelist it (and the
            // matching connect endpoint) so it doesn't get blocked.
            scriptSrc: [
              "'self'",
              "'unsafe-inline'",
              "https://static.cloudflareinsights.com",
            ],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
            imgSrc: ["'self'", "data:", "https:", "blob:"],
            connectSrc: [
              "'self'",
              "https://nominatim.openstreetmap.org",
              "https://*.openstreetmap.org",
              "https://tiles.openfreemap.org",
              "https://*.openfreemap.org",
              // MapLibre basemap tiles + style JSON from CartoCDN
              "https://basemaps.cartocdn.com",
              "https://*.basemaps.cartocdn.com",
              // Cloudflare Insights beacon endpoint
              "https://cloudflareinsights.com",
              "https://*.cloudflareinsights.com",
            ],
            // MapLibre GL spawns its worker from a Blob URL — required, or
            // the map fails to render under CSP.
            workerSrc: ["'self'", "blob:"],
            childSrc: ["'self'", "blob:"],
            mediaSrc: ["'self'", "blob:"],
            frameSrc: ["'none'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error("CORS_NOT_ALLOWED"));
      }
    },
    credentials: true,
  }),
);

// AI sohbetinde ek dosya (küçültülmüş görsel / metin) gövdede base64 gelir; sadece
// o uçlara geniş limit, diğer her yerde 1mb.
const jsonSmall = express.json({ limit: "1mb" });
const jsonLarge = express.json({ limit: "10mb" });
app.use((req, res, next) =>
  req.method === "POST" && /^\/api\/ai\/chats\/[^/]+\/messages$/.test(req.path)
    ? jsonLarge(req, res, next)
    : jsonSmall(req, res, next),
);
app.use(rateLimit);

// Yüklenen belgeler (ruhsat, vergi levhası vb.) yalnızca yönetici oturumuyla açılır.
app.use("/uploads", requireAdmin, express.static(path.join(__dirname, "uploads")));
app.use("/api/uploads", requireAdmin, express.static(path.join(__dirname, "uploads")));

app.get("/health", (_req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || "development" });
});

// Panel subdomain'i: kök yollar panelin kendi rotalarıdır, API değil.
// API router'ları aşağıda hem /api hem de kökten mount ediliyor; panelin
// görünüm adlarının çoğu (/reservations, /customers, ...) bunlarla çakışıyor.
// Bu yüzden mount'lardan önce paneli servis edip zinciri burada kesiyoruz.
// Statik dosyalar (uzantılı yollar) ve /api altındakiler dokunulmadan geçer.
app.use((req, res, next) => {
  if (!isAdminHost(req)) return next();
  if (req.method !== "GET") return next();
  if (req.path.startsWith("/api")) return next();
  if (path.extname(req.path)) return next();
  const adminHtml = path.join(distPath, "admin.html");
  if (!existsSync(adminHtml)) return next();
  return res.sendFile(adminHtml);
});

function mountRoutes(basePath, router, ...middleware) {
  const stack = middleware.length ? [...middleware, router] : [router];
  app.use(basePath, ...stack);
  if (basePath !== "/api") {
    app.use(`/api${basePath}`, ...stack);
  }
}

mountRoutes("/auth", authRouter);
mountRoutes("/bookings", bookingsRouter);
mountRoutes("/enquiries", enquiriesRouter);
mountRoutes("/partner-applications", partnerApplicationsRouter);
mountRoutes("/transporter-applications", transporterApplicationsRouter);
mountRoutes("/policy-content", policyContentRouter);
mountRoutes("/blog-posts", blogPostsRouter);
mountRoutes("/stats", statsRouter, requireAdmin);
mountRoutes("/drivers", driversRouter);
mountRoutes("/vehicles", vehiclesRouter);
mountRoutes("/operations", operationsRouter);
mountRoutes("/countries", countriesRouter, requireAdmin);
mountRoutes("/cities", citiesRouter, requireAdmin);
mountRoutes("/districts", districtsRouter, requireAdmin);
mountRoutes("/locations", locationsRouter, requireAdmin);
mountRoutes("/agencies", agenciesRouter, requireAdmin);
mountRoutes("/agency", agencyPanelRouter, requireAuth, requireRole("agency"));
mountRoutes("/reservations", reservationsRouter);
mountRoutes("/customers", customersRouter);
mountRoutes("/suppliers", suppliersRouter);
mountRoutes("/payments", paymentsRouter, requireAdmin);
mountRoutes("/ledger", ledgerRouter);
mountRoutes("/documents", documentsRouter);
// Auth is handled inside the router: /public/:slug is open, the rest is admin-only.
mountRoutes("/pages", pagesRouter);
mountRoutes("/reports", reportsRouter, requireAdmin);
mountRoutes("/flights", flightsRouter);
// AI sohbet paneli: yalnızca /api/ai altında, admin yetkisi router içinde.
app.use("/api/ai", aiRouter);

function resolvePrerenderedHtml(distPath, urlPath) {
  const normalized = urlPath.replace(/\/$/, "") || "/";
  if (normalized === "/") {
    return path.join(distPath, "index.html");
  }
  const segments = normalized.replace(/^\//, "");
  return path.join(distPath, segments, "index.html");
}

function send404(res) {
  res.status(404).type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>404 — VIP Transfer</title></head>
<body style="font-family:sans-serif;text-align:center;padding:4rem;background:#f2efe8;color:#1a1a2e">
<h1>404</h1><p>Page not found.</p><a href="/">Back to home</a>
</body></html>`);
}

function isAdminHost(req) {
  const host = (req.hostname || "").toLowerCase();
  return adminHosts.includes(host) || aiHosts.includes(host);
}

// Production (or built dist present): serve frontend, panel on its own host
const distPath = path.join(__dirname, "..", "dist");
const serveFrontend = isProd || existsSync(distPath);

if (serveFrontend && existsSync(distPath)) {
  // Dynamic sitemap: merge the build-time sitemap with published custom pages so
  // admin-created pages are discoverable without a rebuild. Must precede static.
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const base = readFileSync(path.join(distPath, "sitemap.xml"), "utf-8");
      const [pages, blogArticles] = await Promise.all([
        prisma.customPage.findMany({ where: { status: "published" } }),
        prisma.blogArticle.findMany({ where: { status: "published" } }),
      ]);
      const SITE = "https://viptransfer.com";
      const lastmod = new Date().toISOString().split("T")[0];
      const pageUrls = pages
        .map((page) => {
          const slugs = populatedSlugs(page);
          const langs = Object.keys(slugs);
          if (!langs.length) return "";
          const href = (l) => `${SITE}${langPath(l, slugs[l])}`;
          const xDefaultLang = langs.includes("en") ? "en" : langs[0];
          const alts = [...langs, "x-default"]
            .map((lang) => {
              const targetLang = lang === "x-default" ? xDefaultLang : lang;
              return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href(targetLang)}"/>`;
            })
            .join("\n");
          return langs
            .map(
              (l) => `  <url>\n    <loc>${href(l)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alts}\n  </url>`,
            )
            .join("\n");
        })
        .filter(Boolean)
        .join("\n");
      const blogUrls = blogArticles
        .map((article) => {
          let translations = {};
          try { translations = JSON.parse(article.translations || "{}"); } catch {}
          const langs = ["tr", "en", "de"].filter((lang) => translations[lang]?.title);
          if (!langs.length) return "";
          const href = (lang) => `${SITE}${lang === "tr" ? "" : `/${lang}`}/blog/${article.slug}`;
          const alts = [...langs, "x-default"]
            .map((lang) => {
              const targetLang = lang === "x-default" ? (langs.includes("en") ? "en" : langs[0]) : lang;
              return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href(targetLang)}"/>`;
            })
            .join("\n");
          return langs
            .map((lang) => `  <url>\n    <loc>${href(lang)}</loc>\n    <lastmod>${new Date(article.updatedAt).toISOString().split("T")[0]}</lastmod>\n${alts}\n  </url>`)
            .join("\n");
        })
        .filter(Boolean)
        .join("\n");
      const extra = [pageUrls, blogUrls].filter(Boolean).join("\n");
      const merged = extra
        ? base
            .replace(/<urlset(?![^>]*xmlns:xhtml)/, '<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml"')
            .replace(/<\/urlset>\s*$/, `${extra}\n</urlset>`)
        : base;
      res.set("Content-Type", "application/xml; charset=utf-8");
      return res.send(merged);
    } catch (error) {
      console.error("dynamic sitemap", error);
      return res.sendFile(path.join(distPath, "sitemap.xml"));
    }
  });

  // Panel subdomain'i tamamen taramaya kapalı; public robots.txt'in üstüne geçer.
  app.get("/robots.txt", (req, res, next) => {
    if (!isAdminHost(req)) return next();
    res.type("text/plain").send("User-agent: *\nDisallow: /\n");
  });

  // redirect:false — prerendered pages live in dist/<route>/index.html; without
  // it express.static would 301 /blog/x to /blog/x/, contradicting the canonical.
  app.use(express.static(distPath, { fallthrough: true, index: false, redirect: false }));

  // Parse an optional /en|/de language prefix + single-segment slug candidate
  // for DB-backed custom pages. Returns null for nested or non-matching paths.
  const parseCustomPagePath = (urlPath) => {
    const clean = urlPath.replace(/^\/+|\/+$/g, "");
    if (!clean) return null;
    const m = clean.match(/^(?:(en|de)\/)?([a-z0-9-]+)$/i);
    if (!m) return null;
    return { lang: m[1] || "tr", slug: m[2].toLowerCase() };
  };

  const appShellPath = () => {
    const shell = path.join(distPath, "app-shell.html");
    return existsSync(shell) ? shell : path.join(distPath, "index.html");
  };

  app.get("/{*splat}", async (req, res, next) => {
    const urlPath = req.path;

    // Skip API routes — they are handled by mounted routers above
    if (urlPath.startsWith("/api")) return next();

    // Public domainde panele erişim yok — /admin tamamen kapalı.
    if (urlPath.startsWith("/admin")) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }

    const htmlPath = resolvePrerenderedHtml(distPath, urlPath);
    const hasSnapshot = existsSync(htmlPath);

    // DB-backed custom page: render full SEO HTML so crawlers see the content.
    // Checked before build-time snapshots so admin edits win over the static copy.
    const candidate = parseCustomPagePath(urlPath);
    if (candidate) {
      try {
        const pages = await prisma.customPage.findMany({ where: { status: "published" } });
        const match = resolveByLangSlug(pages, candidate.lang, candidate.slug);
        if (match?.redirectTo) return res.redirect(301, match.redirectTo);
        if (match) {
          const { page, translations } = match;
          const shell = readFileSync(appShellPath(), "utf-8");
          const html = renderCustomPageHtml(shell, { ...page, translations }, candidate.lang);
          res.set("Content-Type", "text/html; charset=utf-8");
          return res.send(html);
        }
        // Slug exists but not in this language: no duplicate/foreign-language
        // content for crawlers. The SPA shell still boots so the in-app
        // language switcher keeps working.
        if (!hasSnapshot && pages.some((p) => p.slug === candidate.slug || Object.values(populatedSlugs(p)).includes(candidate.slug))) {
          return res.status(404).sendFile(appShellPath());
        }
      } catch (error) {
        console.error("custom page render", urlPath, error);
      }
    }

    if (hasSnapshot) return res.sendFile(htmlPath);

    // Client-only routes + home keep returning 200; anything else is a real
    // 404 (the SPA shell still boots so the user sees the in-app 404 view).
    if (!path.extname(urlPath)) {
      const knownClientRoute = /^\/(?:(?:en|de)\/)?(?:blog\/[a-z0-9-]+|(?:yardim|medyada-biz|deneyim|partner-application|transporter-application|contact|account-deletion))\/?$/i.test(urlPath)
        || /^\/(?:(?:en|de)\/)?$/.test(urlPath);
      // dist/index.html is the prerendered Turkish homepage; other routes get
      // the clean shell so they never carry the homepage's title/canonical.
      const file = appShellPath();
      return knownClientRoute ? res.sendFile(file) : res.status(404).sendFile(file);
    }

    return next();
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: "NOT_FOUND" });
});

app.use((err, _req, res, _next) => {
  if (err?.message === "CORS_NOT_ALLOWED") {
    return res.status(403).json({ error: "CORS_FORBIDDEN" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "SERVER_ERROR" });
});

app.listen(PORT, async () => {
  console.log(`API server running on http://localhost:${PORT}`);
  console.log(`Database: ${process.env.DATABASE_URL || "file:./dev.db (default)"}`);
  try {
    const matched = await rematchBookingsWithoutCity();
    if (matched > 0) console.log(`City matcher: ${matched} booking(s) linked to cities`);
  } catch (err) {
    console.error("City matcher startup error:", err);
  }
});
