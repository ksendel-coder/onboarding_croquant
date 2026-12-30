export function widgetTestPreviewPath(path?: string): string | null {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const normalized = path?.trim().replace(/\/$/, "");
  const route = base && normalized?.startsWith(`${base}/`) ? normalized.slice(base.length) : normalized;
  switch (route) {
    case undefined:
    case "":
    case "/widget-test":
      return "/widget-test";
    case "/widget-test/profile":
      return "/widget-test/profile";
    default:
      return null;
  }
}

export function widgetTestPageURL(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, "")}${path}`;
}
