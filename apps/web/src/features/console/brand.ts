import { readMeta } from "@mtt/contracts/runtime";

/** `VITE_BRAND_LOGO`: the address of an image, or a text to show in its place. */
const LOGO: string = (import.meta.env.VITE_BRAND_LOGO || readMeta("brand-logo") || "").trim();
const isImage = /^(https?:\/\/|\/|data:image\/)/i.test(LOGO);

export const BRAND_IMAGE = isImage ? LOGO : "";
export const BRAND_TEXT = isImage ? "" : LOGO;
/** What the brand's links are called. */
export const BRAND_NAME = BRAND_TEXT || "Mesh Things";
