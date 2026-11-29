import { useState, type FormEvent } from "react";
import axios from "axios";
import { authAPI } from "../../../../Api/auth";
import { AUTH_EXPIRED_EVENT, AUTH_TOKEN_KEY } from "../../../../Utils/constants";
import styles from "./Profile.module.scss";

export function DeleteAccountSection() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const data = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      await authAPI.deleteAccount(String(data.get("password") ?? ""));
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    } catch (error) {
      setError(axios.isAxiosError(error) && error.response?.status === 403
        ? "Текущий пароль неверен."
        : "Не удалось удалить аккаунт. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.form} ${styles.deleteAccount}`} onSubmit={(event) => void remove(event)}>
      <p>Аккаунт будет удалён без возможности восстановления. Вы потеряете доступ к своим приложениям и сценариям.</p>
      <label htmlFor="delete-account-password">Текущий пароль</label>
      <input id="delete-account-password" name="password" type="password"
        autoComplete="current-password" required disabled={busy} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.deleteButton} type="submit" disabled={busy}>
        {busy ? "Удаление…" : "Удалить аккаунт навсегда"}
      </button>
    </form>
  );
}
