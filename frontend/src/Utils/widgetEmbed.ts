export type WidgetIntegration = {
  scriptUrl: string;
  apiUrl: string;
  appKey: string;
};

function isPublicHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

export function makeWidgetEmbed({
  scriptUrl,
  apiUrl,
  appKey,
}: WidgetIntegration): string {
  if (!isPublicHttpUrl(scriptUrl) || !isPublicHttpUrl(apiUrl)) {
    throw new Error("Укажите абсолютные URL скрипта и API");
  }
  if (!appKey.trim()) throw new Error("Не найден публичный ключ приложения");

  const literal = (value: string) => JSON.stringify(value).replaceAll("<", "\\u003c");
  return `<script type="module">
  import { mountOnboardingWidget } from ${literal(scriptUrl)};

  mountOnboardingWidget({
    appKey: ${literal(appKey)},
    apiUrl: ${literal(apiUrl)},
  });
</script>`;
}
