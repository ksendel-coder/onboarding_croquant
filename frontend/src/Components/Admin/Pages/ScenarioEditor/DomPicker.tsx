import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { onboardingAPI } from "../../../../Api/onboarding";
import { selectCurrentApp } from "../../../../Api/helpers/helpers";
import { connectedSiteOrigin, connectedSitePage } from "../../../../Utils/connectedSite";
import { isValidSelector, selectorForElement } from "../../../../Utils/domSelector";
import { useAuth } from "../../../Auth/AuthContext";
import { widgetTestPageURL, widgetTestPreviewPath } from "../../../WidgetTest/previewPath";
import styles from "./DomPicker.module.scss";

interface DomPickerProps {
  active: boolean;
  appId?: string;
  pagePath: string;
  onSelect: (selector: string) => void;
  onCancel: () => void;
}

export function DomPicker({ active, appId, pagePath, onSelect, onCancel }: DomPickerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const testPath = widgetTestPreviewPath(pagePath);
  const { user } = useAuth();
  const apps = useQuery({ queryKey: ["apps", user?.id], queryFn: onboardingAPI.getApps, enabled: active && !testPath });
  const app = appId ? apps.data?.find((item) => item.id === appId) : selectCurrentApp(apps.data ?? []);
  const externalPage = testPath ? null : connectedSitePage(connectedSiteOrigin(app?.allowed_origins), pagePath);

  useEffect(() => {
    if (!active || !testPath) return;

    const iframe = iframeRef.current;
    if (!iframe) return;

    let cleanup = () => {};

    const install = () => {
      cleanup();

      let doc: Document | null = null;

      try {
        doc = iframe.contentDocument;
      } catch {
        return;
      }

      if (!doc) return;

      let highlighted: HTMLElement | null = null;
      let oldOutline = "";

      const clearHighlight = () => {
        if (highlighted) {
          highlighted.style.outline = oldOutline;
        }

        highlighted = null;
      };

      const handleHover = (event: MouseEvent) => {
        const target = event.target as HTMLElement;

        if (target.nodeType !== 1) return;

        clearHighlight();

        highlighted = target;
        oldOutline = target.style.outline;

        target.style.outline = "3px solid #706cf5";
      };

      const handleClick = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();

        const target = event.target as Element;
        if (target.nodeType !== 1) return;

        const selector = selectorForElement(target);

        onSelect(selector);
      };

      doc.addEventListener("mouseover", handleHover, true);
      doc.addEventListener("click", handleClick, true);

      cleanup = () => {
        doc.removeEventListener("mouseover", handleHover, true);
        doc.removeEventListener("click", handleClick, true);
        clearHighlight();
      };
    };

    iframe.addEventListener("load", install);
    install();

    return () => {
      iframe.removeEventListener("load", install);
      cleanup();
    };
  }, [active, onSelect, testPath]);

  if (!active) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.overlay__modal}>
        <div className={styles.overlay__header}>
          <div>
            <h3>Выбор элемента сайта</h3>
            <p>Нажмите на элемент, для которого нужна подсказка.</p>
          </div>
          <button type="button" onClick={onCancel}>✕</button>
        </div>
        {testPath ? (
          <iframe ref={iframeRef} src={`${widgetTestPageURL(testPath)}?dom-picker`} title="Выбор DOM-элемента" className={styles.overlay__preview} />
        ) : externalPage ? (
          <ExternalPicker key={externalPage.href} page={externalPage} onSelect={onSelect} onCancel={onCancel} />
        ) : (
          <p role="status">{apps.isPending ? "Загружаем подключённый сайт…" :
            "Добавьте адрес сайта в профиле или укажите CSS-селектор вручную."}</p>
        )}
      </div>
    </div>
  );
}

function ExternalPicker({ page, onSelect, onCancel }: {
  page: URL;
  onSelect: (selector: string) => void;
  onCancel: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [connected, setConnected] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const src = new URL(page);
  src.searchParams.set("croquant-preview", "picker");

  const handleMessage = useEffectEvent((event: MessageEvent) => {
    if (event.source !== frame.current?.contentWindow || event.origin !== page.origin ||
        event.data?.type !== "croquant-picker-result") return;
    if (event.data.action === "ready") setConnected(true);
    if (event.data.action === "cancel") onCancel();
    if (event.data.action === "select" && typeof event.data.selector === "string" && isValidSelector(event.data.selector)) {
      onSelect(event.data.selector);
    }
  });

  useEffect(() => {
    const listener = (event: MessageEvent) => handleMessage(event);
    window.addEventListener("message", listener);
    const timer = window.setTimeout(() => setTimedOut(true), 10_000);
    return () => {
      window.removeEventListener("message", listener);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {timedOut && !connected && (
        <p role="status">Выбор элемента не подключился. Проверьте код виджета на этой странице или введите селектор вручную.</p>
      )}
      <iframe ref={frame} src={src.href} title="Выбор DOM-элемента" className={styles.overlay__preview}
        referrerPolicy="origin" sandbox="allow-scripts allow-same-origin allow-forms" />
    </>
  );
}
