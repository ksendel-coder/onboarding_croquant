import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { CalendarDays, Check, Clock3, RotateCcw, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { onboardingAPI } from "../../../../Api/onboarding";
import type { TourVersionHistoryItem } from "../../../../Types";
import { VersionContents } from "./VersionContents";
import styles from "./VersionHistoryModal.module.scss";

interface Props {
  tourId: string;
  tourTitle: string;
  onClose: () => void;
}

function formatDate(value: string | null): string {
  if (!value) return "Дата не указана";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Дата не указана"
    : new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit", month: "2-digit", year: "numeric",
      }).format(date);
}

function messageFromError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response?.status === 401) return "Сессия истекла. Войдите снова.";
    if (error.response?.status === 403) return "Нет прав на этот сценарий.";
    if (error.response?.status === 404) return "Сценарий или версия недоступны.";
    if (error.response?.status === 409) return "Не удалось заменить черновик. Обновите список версий.";
  }
  return "Не удалось выполнить операцию. Попробуйте ещё раз.";
}

export function VersionHistoryModal({ tourId, tourTitle, onClose }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const restoreTrigger = useRef<HTMLButtonElement | null>(null);
  const [selected, setSelected] = useState<TourVersionHistoryItem | null>(null);
  const [viewedVersion, setViewedVersion] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState(false);

  const versionsQuery = useQuery({
    queryKey: ["tour-versions", tourId],
    queryFn: () => onboardingAPI.getTourVersions(tourId),
    staleTime: 0,
    refetchOnMount: "always",
  });

  const restore = useMutation({
    mutationFn: (versionId: string) => onboardingAPI.restoreTourVersion(tourId, versionId),
    onSuccess: async () => {
      setSelected(null);
      setRestoreSuccess(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tour-versions", tourId] }),
        queryClient.invalidateQueries({ queryKey: ["tour-version-preview", tourId] }),
        queryClient.invalidateQueries({ queryKey: ["tours"] }),
        queryClient.invalidateQueries({ queryKey: ["scenario-edit-tour", tourId] }),
        queryClient.invalidateQueries({ queryKey: ["scenario-edit-settings", tourId] }),
        queryClient.invalidateQueries({ queryKey: ["hints", tourId] }),
        queryClient.invalidateQueries({ queryKey: ["tour-preview", tourId] }),
      ]);
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (selected) cancelRef.current?.focus();
    else restoreTrigger.current?.focus();
  }, [selected]);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (restore.isPending) return;
    if (selected) setSelected(null);
    else onClose();
  }

  const versions = [...(versionsQuery.data ?? [])].sort((a, b) => b.version - a.version);

  function close() {
    if (restore.isPending) return;
    onClose();
  }

  return (
    <dialog ref={dialogRef} className={styles.overlay} aria-label={`История версий: ${tourTitle}`} onCancel={handleCancel} onClick={(e) => {
      if (!selected && e.target === e.currentTarget) close();
    }}>
      <section
        className={styles.modal}
        inert={Boolean(selected)}
      >
        <header className={styles.header}>
          <div>
            <h2>История версий</h2>
            <p>{tourTitle}</p>
          </div>
          <button type="button" className={styles.close} onClick={close} disabled={restore.isPending} aria-label="Закрыть">
            <X size={25} />
          </button>
        </header>

        <div className={styles.content}>
          {versionsQuery.isPending && <p role="status">Загрузка версий…</p>}
          {versionsQuery.isError && (
            <div role="alert" className={styles.noticeError}>
              <p>{messageFromError(versionsQuery.error)}</p>
              <button type="button" onClick={() => void versionsQuery.refetch()}>Повторить</button>
            </div>
          )}
          {versionsQuery.isSuccess && versions.length === 0 && <p>Пока нет версий сценария.</p>}

          {versionsQuery.isSuccess && versions.map((item) => {
            const canRestore = (item.status === "archived" || item.status === "published") && Boolean(item.published_at);
            const statusName = item.status === "published"
              ? "Опубликована"
              : item.status === "archived" ? "Архивная" : "Черновик";
            return (
              <article className={styles.version} key={item.id}>
                <div className={styles.info}>
                  <div className={styles.topline}>
                    <strong>v{item.version}</strong>
                    <span className={`${styles.status} ${(item.status === "draft" ? styles.draftStatus : styles[item.status])}`}>
                      <span className={styles.dot} />{statusName}
                    </span>
                  </div>
                  <div className={styles.detail}>
                    <CalendarDays size={16} aria-hidden="true" />
                    <time dateTime={item.published_at ?? item.created_at}>
                      {formatDate(item.published_at ?? item.created_at)}
                    </time>
                  </div>
                  <button type="button" className={styles.viewButton}
                    aria-expanded={viewedVersion === item.id}
                    onClick={() => setViewedVersion((current) => current === item.id ? null : item.id)}>
                    {viewedVersion === item.id ? "Скрыть" : "Посмотреть"}
                  </button>
                </div>
                <div className={styles.action}>
                  {item.status === "published" && (
                    <span className={styles.current}><Check size={16} /> Текущая</span>
                  )}
                  {canRestore ? (
                    <button type="button" className={styles.restoreButton}
                      disabled={restore.isPending} onClick={(event) => {
                        restoreTrigger.current = event.currentTarget;
                        restore.reset();
                        setSelected(item);
                      }}>
                      <RotateCcw size={15} /> {item.status === "published" ? "Взять за основу" : "Откатить"}
                    </button>
                  ) : item.status === "draft" ? (
                    <span className={styles.draftLabel}><Clock3 size={15} /> Черновик</span>
                  ) : (
                    item.status === "archived" && <span className={styles.draftLabel}>Недоступна</span>
                  )}
                </div>
                {viewedVersion === item.id && (
                  <div className={styles.versionContents}>
                    <VersionContents key={item.id} tourId={tourId} versionId={item.id} />
                  </div>
                )}
              </article>
            );
          })}

          {!selected && restore.isError && <p role="alert" className={styles.noticeError}>{messageFromError(restore.error)}</p>}
          {restoreSuccess && (
            <div className={styles.noticeSuccess} role="status">
              <p>Версия восстановлена в черновик. Опубликованная версия пока не изменилась.</p>
              <button type="button" onClick={() => {
                onClose();
                navigate(`/admin/scenarios/${tourId}/edit`);
              }}>
                Открыть черновик
              </button>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <div className={styles.confirmOverlay}>
          <section className={styles.confirm} role="alertdialog" aria-modal="true"
            aria-labelledby="restore-confirm-title" aria-describedby="restore-confirm-desc">
            <h3 id="restore-confirm-title">{selected.status === "published"
                ? `Взять v${selected.version} за основу черновика?`
                : `Восстановить v${selected.version} в черновик?`}</h3>
            <p id="restore-confirm-desc">
              Текущий черновик будет полностью заменён: шаги и настройки запуска.
              Закройте другие вкладки редактора, чтобы их изменения не перезаписали восстановленный черновик. Опубликованная версия останется прежней,
              пока вы не опубликуете восстановленный черновик.
            </p>
            {restore.isError && <p className={styles.noticeError} role="alert">{messageFromError(restore.error)}</p>}
            <div className={styles.confirmButtons}>
              <button type="button" ref={cancelRef} className={styles.cancelButton} disabled={restore.isPending}
                onClick={() => setSelected(null)}>Отмена</button>
              <button type="button" className={styles.dangerButton} disabled={restore.isPending}
                onClick={() => restore.mutate(selected.id)}>
                {restore.isPending ? "Восстанавливаем…" : "Заменить черновик"}
              </button>
            </div>
          </section>
        </div>
      )}
    </dialog>
  );
}
