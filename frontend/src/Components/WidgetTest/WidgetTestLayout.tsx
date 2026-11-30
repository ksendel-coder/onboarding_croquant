import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { API_URL, ONBOARDING_APP_KEY } from "../../Config/env";
import styles from "./WidgetTest.module.scss";

export function WidgetTestLayout() {
  const { pathname, search } = useLocation();
  const picking = new URLSearchParams(search).has("dom-picker");
  const queryKey = new URLSearchParams(search).get("app_key") ?? "";
  const linkKey = /^pk_[\w-]+$/.test(queryKey) ? queryKey : "";
  const appKey = linkKey || sessionStorage.getItem("widget-test-app-key") || ONBOARDING_APP_KEY;
  const start = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (picking || !appKey) return;
    if (linkKey) sessionStorage.setItem("widget-test-app-key", linkKey);

    let active = true;
    let destroy: (() => void) | undefined;
    // Use an absolute URL so Vite serves the public module without an import query.
    const scriptUrl = new URL(`${import.meta.env.BASE_URL}onboarding-widget.js`, document.baseURI).href;
    void import(/* @vite-ignore */ scriptUrl)
      .then(({ mountOnboardingWidget }) => {
        if (active) {
          const widget = mountOnboardingWidget({ appKey, apiUrl: API_URL });
          destroy = widget;
          start.current = widget.start;
        }
      })
      .catch((error: unknown) => {
        if (active) console.error("Не удалось подключить виджет онбординга.", error);
      });

    return () => {
      active = false;
      start.current = undefined;
      destroy?.();
    };
  }, [appKey, linkKey, pathname, picking]);

  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <Link to="/widget-test" className={styles.logo}>Demo Site</Link>
        <nav className={styles.nav} aria-label="Меню сайта">
          <NavLink to="/widget-test" end>Главная</NavLink>
          <NavLink to="/widget-test/profile">Профиль</NavLink>
        </nav>
        {!picking && appKey && (
          <button type="button" onClick={() => start.current?.()}>Запустить онбординг</button>
        )}
      </header>

      <Outlet />

      {!picking && !appKey && (
        <p className={styles.error} role="alert">
          Откройте демо-ссылку из раздела подключения виджета.
        </p>
      )}
    </div>
  );
}
