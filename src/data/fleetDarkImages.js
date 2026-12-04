// Transparent vehicle assets from the reference fleet, plus our edited Maybach cutout.
// Used only for dark appearance; vehicle keys and booking capacities are unchanged.
export const fleetDarkImages = {
  eClass: "/images/fleet/transfeero/standard.avif",
  sClass: "/images/fleet/transfeero/first-class.avif",
  vClassStandard: "/images/fleet/transfeero/van-standard.avif",
  vClassLux: "/images/fleet/transfeero/van-first-class.avif",
  vClassUltraLux: "/images/fleet/transfeero/van-first-class.avif",
  sprinterStandard: "/images/fleet/transfeero/minibus.avif",
  sprinterUltraLux: "/images/fleet/transfeero/minibus.avif",
  maybach: "/images/fleet/maybach-dark-catalog-v2.png",
};

// Studio cutouts used on light appearance.
export const fleetLightImages = {
  eClass: "/images/fleet/e-class.png",
  sClass: "/images/fleet/s-class.png",
  maybach: "/images/fleet/maybach.png",
  vClassStandard: "/images/fleet/v-class-standard.png",
  vClassLux: "/images/fleet/v-class-lux.png",
  vClassUltraLux: "/images/fleet/v-class-ultra-lux.png",
  sprinterStandard: "/images/fleet/sprinter-standard.png",
  sprinterUltraLux: "/images/fleet/sprinter-ultra-lux.png",
};

// Vehicle cutout shown on the home fleet and the booking service step.
export function fleetCutoutImage(key, theme, fallback) {
  const map = theme === "dark" ? fleetDarkImages : fleetLightImages;
  return map[key] || fallback;
}
