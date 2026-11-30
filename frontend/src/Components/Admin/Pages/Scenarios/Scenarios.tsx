import { memo, useMemo, useState } from "react";
import { Button } from "../../../UI/Button";
import { Filters } from "../../../UI/Filters/Filters";
import cn from "classnames";
import styles from "./Styles.module.scss";
import { Checkbox } from "../../../UI/Checkbox";
import { useToursQuery } from "../../../../Hooks/useToursQuery";
import { useDeleteTourMutation } from "../../../../Hooks/useDeleteTourMutation";
import { onboardingAPI } from "../../../../Api/onboarding";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import { ScenarioActions } from "./ScenarioActions";
import { VersionHistoryModal } from "./VersionHistoryModal";

function ScenariosComponent() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [historyTour, setHistoryTour] = useState<{ id: string; title: string } | null>(null);
  const { data: scenarios = [], isLoading, error, refetch } = useToursQuery();
  const deleteMutation = useDeleteTourMutation();
  const navigate = useNavigate();

  const filteredScenarios = useMemo(() => {
    return scenarios.map((item) => ({
      item,
      isPublished: item.has_published && !item.has_unpublished_changes,
    })).filter(({ item, isPublished }) => {
      const matchesSearch = item.title.toLowerCase().includes(search.trim().toLowerCase());
      const displayStatus = isPublished ? "published" : "draft";
      const matchesStatus = status === "all" || displayStatus === status;
      return matchesSearch && matchesStatus;
    });
  }, [scenarios, search, status]);

  const handleDelete = (id: string) => { deleteMutation.mutate(id); };
  const handleToggleEnabled = async (id: string, enabled: boolean) => {
    try {
      await onboardingAPI.updateTourMeta(id, { enabled });
      await refetch();
      
    } catch (error) {
      console.error("TOGGLE ENABLED ERROR", error);
    }
  };

  const handleEdit = (id: string) => {
    navigate(`/admin/scenarios/${id}/edit`);
  };

  if (isLoading) return <div>Загрузка...</div>;
  if (error) return <div>Ошибка загрузки сценариев</div>;

  return (
    <main className={styles.main}>
      <div className={styles.main__info}>
        <div className={styles.main__info__block}>
          <h1 className={styles.main__info__block__title}>Сценарии онбординга</h1>
          <p className={styles.main__info__block__p}>Список и подсказки</p>
        </div>
        <Button 
          color="primary" 
          className={styles.main__info__button} 
          onClick={() => navigate("/admin/scenarios/new")}>
          + Создать сценарий
        </Button>
      </div>

      <Filters
        search={search}
        status={status}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
      />

      <table className={styles.page__table}>
        <thead>
          <tr className={styles.page__table__header}>
            <th>Название сценария</th>
            <th>Статус</th>
            <th>Обновлен</th>
            <th>Шагов</th>
            <th>Показ</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
           {filteredScenarios.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.page__table__empty}>
                  {scenarios.length === 0 ? "Создайте свой первый сценарий" : "По вашему запросу ничего не найдено"}
                </td>
              </tr>
          ) : (
          filteredScenarios.map(({ item, isPublished }) => (
            <tr className={styles.page__table__row} key={item.id}>
              <td className={styles.page__table__row__name}>{item.title}</td>

              <td>
                <span className={cn(styles.page__table__row__status, isPublished
                  ? styles.page__table__row__status__success : styles.page__table__row__status__warning)}
                >
                <span className={styles.page__table__row__status__dot} />
                  {isPublished ? "Опубликован" : "Черновик"}
                </span>
              </td>

              <td>{item.updated_at ? new Date(item.updated_at).toLocaleDateString() : "—"}</td>
              <td>{item.steps_count ?? "—"}</td>

              <td className={styles.page__table__row__show}>
                <div className={styles.page__table__row__show__checkboxWrapper}>
                  <Checkbox
                    checked={Boolean(item.enabled)}
                    onChange={(checked) => handleToggleEnabled(item.id, checked)}
                    label={item.enabled ? "Вкл" : "Выкл"}
                  />
                </div>
              </td>
                
                <td>
                  <Button size="edit" color="edit" className={styles.page__table__row__edit} onClick={() => handleEdit(item.id)}>
                    <Pencil size={30} />
                    Редактировать
                  </Button>
                  <ScenarioActions
                    onPreview={() => navigate(`/admin/scenarios/${item.id}/preview`)}
                    onHistory={() => setHistoryTour({ id: item.id, title: item.title })}
                    onDelete={() => {handleDelete(item.id)}}
                  />
                </td>
              </tr>
          )))}
        </tbody>
      </table>
      {historyTour && (
        <VersionHistoryModal
          key={historyTour.id}
          tourId={historyTour.id}
          tourTitle={historyTour.title}
          onClose={() => setHistoryTour(null)}
        />
      )}
    </main>
  );
}

export const Scenarios = memo(ScenariosComponent);
