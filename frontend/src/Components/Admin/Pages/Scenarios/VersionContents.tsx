import { useQuery } from "@tanstack/react-query";
import { onboardingAPI } from "../../../../Api/onboarding";
import type { TourPreviewResponse, TourVersionStatus } from "../../../../Types";
import styles from "./VersionHistoryModal.module.scss";

function triggerLabel({ trigger_type, trigger_config }: TourPreviewResponse<TourVersionStatus>) {
  switch (trigger_type) {
    case "delay":
      return `Через ${((trigger_config?.delay_ms ?? 1000) / 1000).toLocaleString("ru-RU")} с`;
    case "scroll_depth":
      return `После прокрутки на ${trigger_config?.scroll_depth ?? 50}%`;
    case "inactivity":
      return `После ${trigger_config?.inactivity_secs ?? 30} с бездействия`;
    case "exit_intent":
      return "При попытке покинуть страницу";
    case "manual":
      return "Ручной запуск";
    case "element_visible":
      return "При появлении элемента";
    default:
      return "При загрузке страницы";
  }
}

export function VersionContents({ tourId, versionId }: { tourId: string; versionId: string }) {
  const query = useQuery({
    queryKey: ["tour-version-preview", tourId, versionId],
    queryFn: ({ signal }) => onboardingAPI.getTourVersionPreview(tourId, versionId, signal),
  });

  if (query.isPending) return <p role="status">Загружаем содержимое версии…</p>;
  if (query.isError) {
    return (
      <div role="alert" className={styles.noticeError}>
        <p>Не удалось загрузить содержимое версии.</p>
        <button type="button" onClick={() => void query.refetch()}>Повторить</button>
      </div>
    );
  }

  const { tour } = query.data;

  return (
    <>
      <dl className={styles.versionSettings}>
        <div><dt>Страница запуска</dt><dd>{tour.target_path || "/"}</dd></div>
        <div><dt>Условие запуска</dt><dd>{triggerLabel(query.data)}</dd></div>
      </dl>
      {tour.hints.length === 0 ? <p>В этой версии нет подсказок.</p> : (
        <ol className={styles.versionHints}>
          {tour.hints.map((hint) => (
            <li key={hint.id}>
              <strong>{hint.title}</strong>
              {hint.content && <p>{hint.content}</p>}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
