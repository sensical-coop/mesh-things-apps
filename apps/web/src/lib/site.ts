/** The hosted service, whose pages search engines should list. */
export const APP_URL = "https://things.sensical.es";
export const SITE = "https://sensical.es";
export const STATUS_URL = "https://status.sensical.es";
export const CONTACT_EMAIL = "info@sensical.es";
export const COPYRIGHT = "© 2027 Sensical SCCL";
export const API_REPOSITORY = "https://github.com/sensical-coop/mesh-things";
export const APPS_REPOSITORY = "https://github.com/sensical-coop/mesh-things-apps";

/** Anchors of the landing page's sections, linked from its hero, its header and the footer. */
export const LANDING_SECTIONS = {
  readings: "readings",
  features: "features",
  plans: "plans",
  faq: "faq",
  contact: "contact",
} as const;
export const pageWidth = "mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6";
