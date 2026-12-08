import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { AppTheme, Hint, TourPreviewResponse } from "../../../../Types";
import styles from "./ScenarioPreview.module.scss";

interface Props {
  page: URL;
  hint?: Hint;
  theme?: AppTheme;
  index: number;
  total: number;
  trigger?: Pick<TourPreviewResponse, "trigger_type" | "trigger_config">;
  onStart: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function ExternalPreview({ page, hint, theme, index, total, trigger, onStart, onNext, onClose }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const instance = useId();
  const requestId = `${instance}:${hint?.id ?? trigger?.trigger_type ?? "idle"}`;
  const [connected, setConnected] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const url = new URL(page);
  url.searchParams.set("croquant-preview", "1");

  const send = () => frame.current?.contentWindow?.postMessage({
    type: "croquant-preview-command", requestId, hint, theme, index, total, trigger,
  }, page.origin);
  const handleMessage = useEffectEvent((event: MessageEvent) => {
    if (event.source !== frame.current?.contentWindow || event.origin !== page.origin ||
        event.data?.type !== "croquant-preview-result") return;
    if (event.data.action === "ready") {
      setConnected(true);
      send();
      return;
    }
    if (event.data.requestId !== requestId) return;
    if (event.data.action === "start") onStart();
    if (event.data.action === "next") onNext();
    if (event.data.action === "close") onClose();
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

  useEffect(() => {
    if (!connected) return;
    frame.current?.contentWindow?.postMessage({
      type: "croquant-preview-command", requestId, hint, theme, index, total, trigger,
    }, page.origin);
  }, [connected, requestId, hint, theme, index, total, trigger, page.origin]);

  return (
    <section className={styles.external}>
      <a href={page.href} target="_blank" rel="noopener noreferrer">Открыть страницу в новой вкладке</a>
      {timedOut && !connected && (
        <p role="status">Предпросмотр не подключился. Проверьте код виджета на этой странице и разрешение на встраивание сайта.</p>
      )}
      <iframe ref={frame} src={url.href} title="Предпросмотр сайта"
        referrerPolicy="origin" sandbox="allow-scripts allow-same-origin allow-forms" />
    </section>
  );
}
