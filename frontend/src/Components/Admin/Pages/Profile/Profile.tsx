import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Link } from "react-router-dom";
import { authAPI } from "../../../../Api/auth";
import { onboardingAPI } from "../../../../Api/onboarding";
import { PUBLIC_API_URL, WIDGET_SCRIPT_URL } from "../../../../Config/env";
import { makeWidgetEmbed } from "../../../../Utils/widgetEmbed";
import { useAuth } from "../../../Auth/AuthContext";
import styles from "./Profile.module.scss";
import { AppOrigins } from "./AppOrigins";
import { DeleteAccountSection } from "./DeleteAccountSection";
import { PasswordSection } from "./PasswordSection";

function initials(first = "", last = "") {
  return `${first.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase() || "?";
}

function apiMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Сессия истекла. Войдите заново.";
    if (error.response?.status === 400) return "Проверьте введённые данные.";
    if (error.response?.status === 403) return "Недостаточно прав.";
  }
  return "Не удалось выполнить запрос. Попробуйте ещё раз.";
}

export function Profile() {
  const { user, updateUser } = useAuth();
  const [editedFirst, setFirst] = useState<string>();
  const first = editedFirst ?? user?.first_name ?? "";
  const [editedLast, setLast] = useState<string>();
  const last = editedLast ?? user?.last_name ?? "";
  const [saving, setSaving] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameSuccess, setNameSuccess] = useState("");
  const [selectedAppId, setSelectedAppId] = useState("");
  const [copyState, setCopyState] = useState<{ text: string; success: boolean } | null>(null);

  useEffect(() => {
    if (!copyState?.success) return;
    const timeout = window.setTimeout(() => setCopyState(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [copyState]);

  const queryClient = useQueryClient();
  const appsKey = ["apps", user?.id] as const;
  const appsQuery = useQuery({
    queryKey: appsKey,
    queryFn: onboardingAPI.getApps,
    enabled: Boolean(user?.id),
  });
  const apps = appsQuery.isError ? [] : appsQuery.data ?? [];
  const app = apps.find((a) => a.id === selectedAppId) ??
    (apps.length === 1 ? apps[0] : null);

  const embed = useMemo(() => {
    if (!app) return "";
    try {
      return makeWidgetEmbed({
        scriptUrl: WIDGET_SCRIPT_URL,
        apiUrl: PUBLIC_API_URL,
        appKey: app.public_key,
      });
    } catch {
      return "";
    }
  }, [app]);

  async function saveNames(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError("");
    setNameSuccess("");
    if (!first.trim() || !last.trim()) {
      setNameError("Укажите имя и фамилию.");
      return;
    }
    setSaving(true);
    try {
      const updated = await authAPI.updateNames(first.trim(), last.trim());
      updateUser(updated);
      setFirst(undefined);
      setLast(undefined);
      setNameSuccess("Данные сохранены.");
    } catch (error) {
      setNameError(apiMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function copyEmbed() {
    if (!embed) return;
    try {
      await navigator.clipboard.writeText(embed);
      setCopyState({ text: "Код скопирован.", success: true });
    } catch {
      setCopyState({ text: "Откройте «Код и публичный ключ», чтобы скопировать код вручную.", success: false });
    }
  }

  if (!user) return <p role="status">Загрузка профиля…</p>;

  return (
    <main className={styles.page}>
      <Link to="/admin/scenarios" className={styles.back}>← Назад к сценариям</Link>
      <h1 className={styles.srOnly}>Профиль и интеграция</h1>
      <div className={styles.grid}>
        <section className={styles.card} aria-labelledby="profile-heading">
          <div className={styles.person}>
            <div className={styles.avatar} aria-hidden="true">
              {initials(user.first_name, user.last_name)}
            </div>
            <h2 id="profile-heading">{user.first_name} {user.last_name}</h2>
          </div>

          <form onSubmit={(event) => void saveNames(event)} className={styles.form}>
            <label htmlFor="profile-first">Имя</label>
            <input id="profile-first" name="first_name" autoComplete="given-name"
              value={first} maxLength={100}
              onChange={(event) => setFirst(event.target.value)} required />

            <label htmlFor="profile-last">Фамилия</label>
            <input id="profile-last" name="last_name" autoComplete="family-name"
              value={last} maxLength={100}
              onChange={(event) => setLast(event.target.value)} required />

            <label htmlFor="profile-email">Email</label>
            <input className={styles.lockedEmail} id="profile-email" type="email" value={user.email} disabled />

            {nameError && <p role="alert" className={styles.error}>{nameError}</p>}
            {nameSuccess && <p role="status" className={styles.success}>{nameSuccess}</p>}
            <div className={styles.profileActions}>
              <button type="submit" className={styles.primary} disabled={saving}>
                {saving ? "Сохранение…" : "Сохранить изменения"}
              </button>
              <button type="button" className={styles.deleteToggle}
                aria-expanded={showDeleteAccount} aria-controls="delete-account-panel"
                onClick={() => setShowDeleteAccount((open) => !open)}>
                Удаление аккаунта
              </button>
            </div>
          </form>

          <div id="delete-account-panel" hidden={!showDeleteAccount}>
            {showDeleteAccount && <DeleteAccountSection />}
          </div>

          <details className={styles.password}>
            <summary>Смена пароля</summary>
            <PasswordSection />
          </details>


        </section>

        <section className={styles.card} aria-labelledby="integration-heading">
          <h2 id="integration-heading">Подключение виджета</h2>
          <p className={styles.description}>
            Скопируйте код и вставьте его на свой сайт перед <code>&lt;/body&gt;</code>.
          </p>

          {appsQuery.isLoading && <p role="status">Загрузка приложений…</p>}
          {appsQuery.isError && (
            <div role="alert">
              Не удалось загрузить приложения.
              <button type="button" onClick={() => void appsQuery.refetch()}>
                Повторить
              </button>
            </div>
          )}
          {!appsQuery.isLoading && !appsQuery.isError && apps.length === 0 && (
            <p>Сохраните первый сценарий, чтобы получить код подключения.</p>
          )}
          {apps.length > 1 && (
            <>
              <label htmlFor="integration-app">Приложение</label>
              <select id="integration-app" value={selectedAppId}
                onChange={(event) => { setSelectedAppId(event.target.value); setCopyState(null); }}>
                <option value="">Выберите приложение</option>
                {apps.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </>
          )}
          {app && (
            <AppOrigins key={app.id} app={app} onSaved={(updated) => {
              queryClient.setQueryData<typeof apps>(appsKey, (current) =>
                current?.map((item) => item.id === updated.id ? updated : item));
            }} />
          )}
          {app && (
            <div className={styles.integrationActions}>
              <Link className={styles.testLink} to={`/widget-test?app_key=${encodeURIComponent(app.public_key)}`}>
                Открыть тестовый сайт
              </Link>
            </div>
          )}
          {app && (
            <>
              {embed ? (
                <details key={app.id} className={styles.integrationDetails}>
                  <summary>Код и публичный ключ</summary>
                  <label htmlFor="integration-key">Публичный ключ приложения</label>
                  <input id="integration-key" value={app.public_key} readOnly />
                  <pre className={styles.code}><code>{embed}</code></pre>
                  <button type="button" className={styles.copy} onClick={() => void copyEmbed()}>
                    Скопировать код
                  </button>
                  {copyState && <p className={styles.copyStatus} role="status">{copyState.text}</p>}
                </details>
              ) : (
                <p role="alert">
                  Проверьте публичный ключ и адреса виджета и API в настройках сборки:
                  VITE_WIDGET_SCRIPT_URL и VITE_PUBLIC_API_URL.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
