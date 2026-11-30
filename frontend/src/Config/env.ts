export const API_URL =
  import.meta.env.VITE_API_URL || "/v1";

export const ONBOARDING_APP_KEY =
  import.meta.env.VITE_ONBOARDING_APP_KEY?.trim() || "";
export const WIDGET_SCRIPT_URL = import.meta.env.VITE_WIDGET_SCRIPT_URL?.trim() ||
  new URL(`${import.meta.env.BASE_URL}onboarding-widget.js`, window.location.origin).href;
export const PUBLIC_API_URL = import.meta.env.VITE_PUBLIC_API_URL?.trim() || new URL(API_URL, window.location.origin).href;
