import { useState, type FormEvent } from "react";
import axios from "axios";
import { authAPI } from "../../../../Api/auth";
import styles from "./Profile.module.scss";

export function PasswordSection() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const current = String(data.get("current_password") ?? "");
    const next = String(data.get("new_password") ?? "");
    const confirmation = String(data.get("confirm_password") ?? "");
    setError("");
    setSaved(false);

    if (Array.from(next).length < 8 || new TextEncoder().encode(next).length > 72) {
      setError("Укажите пароль от 8 символов и не длиннее 72 байт.");
      return;
    }
    if (current === next) {
      setError("Новый пароль должен отличаться от текущего.");
      return;
    }
    if (next !== confirmation) {
      setError("Новый пароль и подтверждение не совпадают.");
      return;
    }

    setBusy(true);
    try {
      await authAPI.changePassword(current, next);
      form.reset();
      setSaved(true);
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      setError(status === 403
        ? "Текущий пароль неверен. Проверьте его и попробуйте ещё раз."
        : "Не удалось сменить пароль. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.form} ${styles.password}`} onSubmit={(event) => void changePassword(event)}>
      <h3>Смена пароля</h3>
      <label htmlFor="profile-current-password">Текущий пароль</label>
      <input id="profile-current-password" name="current_password" type="password"
        autoComplete="current-password" required disabled={busy} />
      <label htmlFor="profile-new-password">Новый пароль</label>
      <input id="profile-new-password" name="new_password" type="password"
        autoComplete="new-password" required disabled={busy} />
      <label htmlFor="profile-confirm-password">Повторите новый пароль</label>
      <input id="profile-confirm-password" name="confirm_password" type="password"
        autoComplete="new-password" required disabled={busy} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {saved && <p role="status" className={styles.success}>Пароль изменён.</p>}
      <button type="submit" className={styles.primary} disabled={busy}>
        {busy ? "Сохранение…" : "Сменить пароль"}
      </button>
    </form>
  );
}
