import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { onboardingAPI } from "../../../../Api/onboarding";
import type { App } from "../../../../Types";
import styles from "./Profile.module.scss";

function parseOrigins(value: string, hasWildcard: boolean): string[] {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Укажите хотя бы один адрес сайта.");

  return [...new Set(lines.map((line) => {
    if (line === "*" && hasWildcard) return line;
    let url: URL;
    try {
      url = new URL(line);
    } catch {
      throw new Error("Некорректный адрес сайта. Пример: https://example.com.");
    }
    if (!/^https?:\/\//i.test(line) || !["https:", "http:"].includes(url.protocol) || url.username || url.password ||
        url.pathname !== "/" || /[?#]/.test(line) || url.hostname.includes("*")) {
      throw new Error("Укажите адрес с протоколом, без пути и параметров, например https://example.com.");
    }
    return url.origin;
  }))];
}

export function AppOrigins({ app, onSaved }: { app: App; onSaved: (app: App) => void }) {
  const [edited, setEdited] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const origins = app.allowed_origins ?? [];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || edited === undefined) return;
    setError("");
    setSaved(false);

    let next: string[];
    try {
      next = parseOrigins(edited, origins.includes("*"));
    } catch (error) {
      setError((error as Error).message);
      return;
    }

    setSaving(true);
    try {
      const updated = await onboardingAPI.updateAppOrigins(app.id, next);
      onSaved(updated);
      setEdited(undefined);
      setSaved(true);
    } catch {
      setError("Не удалось сохранить адреса. Попробуйте ещё раз.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.origins} onSubmit={(event) => void save(event)}>
      <label htmlFor="integration-origins">Где будет работать виджет</label>
      <small id="integration-origins-note">Добавьте адрес каждого сайта, куда вставите код. По одному на строку, например https://example.com.</small>
      <textarea
        id="integration-origins"
        aria-describedby="integration-origins-note"
        value={edited ?? origins.join("\n")}
        placeholder="https://example.com"
        rows={3}
        spellCheck={false}
        disabled={saving}
        onChange={(event) => {
          setEdited(event.target.value);
          setError("");
          setSaved(false);
        }}
      />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {saved && <p role="status" className={styles.success}>Адреса сохранены.</p>}
      <div className={styles.integrationActions}>
        <button type="submit" className={styles.primary} disabled={saving || edited === undefined}>
          {saving ? "Сохранение…" : "Сохранить адреса"}
        </button>
        <Link className={styles.testLink} to={`/widget-test?app_key=${encodeURIComponent(app.public_key)}`}>
          Открыть тестовый сайт
        </Link>
      </div>
    </form>
  );
}
