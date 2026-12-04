import { useMemo, useState } from "react";
import { fleetItems, fleetPreviewKeys } from "../data/content";
import { useI18n } from "../i18n/I18nContext";
import { useTheme } from "../lib/ThemeContext";
import { fleetCutoutImage } from "../data/fleetDarkImages";
import Icon from "./Icon";
import LocationAutocomplete from "./LocationAutocomplete";
import { defaultPickupDate, toPickupISO } from "../utils/datetime";

function VehicleCard({ item, onSearch }) {
  const { t } = useI18n();
  const { key, hoverImage, popular } = item;
  const { theme } = useTheme();
  // Dekupe araç görselleri; rezervasyon adımında (Hizmet seçin) da aynıları kullanılıyor.
  const image = item.imageOverride || fleetCutoutImage(key, theme, item.image);

  const [isExpanded, setIsExpanded] = useState(false);
  const [pickupAt, setPickupAt] = useState(() => toPickupISO(defaultPickupDate()));
  const [fromPoint, setFromPoint] = useState(null);
  const [toPoint, setToPoint] = useState(null);
  const [message, setMessage] = useState("");

  const name = t(`fleet.items.${key}.name`);
  const minPickup = toPickupISO(new Date());

  const handleBook = (event) => {
    event.preventDefault();
    setMessage("");

    const from = (fromPoint?.label || "").trim();
    const to = (toPoint?.label || "").trim();

    if (!pickupAt || !from || !to) {
      setMessage(t("booking.validation"));
      return;
    }

    onSearch?.({
      type: "transfer",
      pickupAt,
      from,
      to,
      fromCoords: fromPoint?.lng != null ? { lng: fromPoint.lng, lat: fromPoint.lat } : undefined,
      toCoords: toPoint?.lng != null ? { lng: toPoint.lng, lat: toPoint.lat } : undefined,
      vehicle: key,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <article
      data-vehicle={key}
      className={`vehicle-card ${popular ? "vehicle-card--popular" : ""}${hoverImage ? " vehicle-card--has-flip" : ""}${isExpanded ? " vehicle-card--booking" : ""}`}
    >
      <div className="vehicle-card-front">
        <div
          className={`vehicle-visual${hoverImage ? " vehicle-visual--flip" : ""}`}
          role="button"
          tabIndex={0}
          aria-expanded={isExpanded}
          aria-controls={`${key}-booking-panel`}
          aria-label={`${name} — ${t("fleet.select")}`}
          onClick={() => setIsExpanded(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsExpanded(true);
            }
          }}
        >
          {popular && <span className="vehicle-popular-badge">{t("booking.mostPopular")}</span>}
          {hoverImage ? (
            <div className="vehicle-flip-inner">
              <div className="vehicle-flip-face vehicle-flip-front">
                <img src={image} alt={name} loading="lazy" />
              </div>
              <div className="vehicle-flip-face vehicle-flip-back">
                <img src={hoverImage} alt={`${name} interior`} loading="lazy" />
              </div>
            </div>
          ) : (
            <img src={image} alt={name} loading="lazy" />
          )}
        </div>
        <div className="vehicle-info">
          <h3>{name}</h3>
          <div className="vehicle-specs">
            <span><Icon name="users" size={16} />{t(`fleet.items.${key}.passengers`)}</span>
            <span><Icon name="bag" size={16} />{t(`fleet.items.${key}.bags`)}</span>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div id={`${key}-booking-panel`} className="vehicle-card-booking-panel">
          <div className="vehicle-back-head">
            <h3>{name}</h3>
            <button
              type="button"
              className="vehicle-booking-close"
              onClick={() => setIsExpanded(false)}
              aria-label={t("close")}
            >
              ×
            </button>
          </div>

          <form className="vehicle-book-form" onSubmit={handleBook}>
            <label className="vehicle-book-field">
              <span>{t("booking.pickupLabel")}</span>
              <input
                type="datetime-local"
                value={pickupAt}
                min={minPickup}
                onChange={(e) => setPickupAt(e.target.value)}
              />
            </label>

            <LocationAutocomplete
              label={t("booking.fromLabel")}
              placeholder={t("booking.fromPlaceholder")}
              point={fromPoint}
              onChange={setFromPoint}
            />

            <LocationAutocomplete
              label={t("booking.toLabel")}
              placeholder={t("booking.toPlaceholder")}
              point={toPoint}
              onChange={setToPoint}
            />

            <button className="vehicle-book-submit" type="submit">
              {t("booking.search")}
            </button>

            {message && (
              <p className="booking-feedback booking-feedback--error" role="status">
                {message}
              </p>
            )}
          </form>
        </div>
      )}
    </article>
  );
}

export default function Fleet({ onSearch, imageOverrides, initiallyExpanded = false }) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(initiallyExpanded);

  const previewItems = useMemo(() => {
    const byKey = new Map(fleetItems.map((item) => [item.key, item]));
    return fleetPreviewKeys.map((key) => byKey.get(key)).filter(Boolean);
  }, []);

  const visibleItems = useMemo(() => {
    if (!showAll) return previewItems;
    // Tam liste, rezervasyon adımındaki sırayla aynı.
    return fleetItems;
  }, [previewItems, showAll]);

  const canToggle = fleetItems.length > previewItems.length;

  const toggleShowAll = () => {
    setShowAll((prev) => {
      const next = !prev;
      if (!next) {
        requestAnimationFrame(() => {
          document.getElementById("fleet")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      return next;
    });
  };

  return (
    <section className="section fleet" id="fleet">
      <div className="fleet-head">
        <div className="fleet-head-copy">
          <p className="fleet-eyebrow">
            <Icon name="taxi" size={16} />
            <span>{t("fleet.eyebrow")}</span>
          </p>
          <h2 className="fleet-title">
            {t("fleet.titleBefore")}
            <span className="fleet-title-accent">{t("fleet.titleAccent")}</span>
          </h2>
        </div>
        {canToggle && (
          <button
            type="button"
            className="fleet-viewall"
            aria-expanded={showAll}
            onClick={toggleShowAll}
          >
            {showAll ? t("fleet.showLess") : t("fleet.viewAll")}
            <Icon name="arrow" size={16} />
          </button>
        )}
      </div>
      <div className={`fleet-grid${showAll ? " fleet-grid--all" : " fleet-grid--preview"}`}>
        {visibleItems.map((item) => (
          <VehicleCard key={item.key} item={imageOverrides?.[item.key] ? { ...item, imageOverride: imageOverrides[item.key] } : item} onSearch={onSearch} />
        ))}
      </div>
    </section>
  );
}
