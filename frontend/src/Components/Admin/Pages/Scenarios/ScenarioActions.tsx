import { useEffect, useRef, useState } from "react";
import styles from "./Styles.module.scss";
import { EllipsisVertical } from "lucide-react";
import cn from "classnames";
import { Trash2, Eye, Clock3 } from "lucide-react";

type Props = {
  onPreview: () => void;
  onHistory: () => void;
  onDelete: () => void;
};

export function ScenarioActions({ onPreview, onHistory, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  const handleAction = (action: () => void) => {
    setOpen(false);
    triggerRef.current?.focus();
    action();
  };

  const toggleMenu = () => {
    if (!open && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 190);
    }
    setOpen((prev) => !prev);
  };

  return (
    <div className={styles.actions} ref={menuRef}>
      <button
        type="button"
        ref={triggerRef}
        className={styles.actions__trigger}
        aria-label="Действия сценария"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggleMenu}
      >
        <EllipsisVertical size={33} color="#94a3b8" />
      </button>

      {open && (
        <div className={cn(styles.actions__menu, openUp && styles.actions__menu_up)} role="menu">
          <button type="button" role="menuitem" onClick={() => handleAction(onPreview)}>
            <Eye size={20} color="#94A3B8" />
            Предпросмотр
          </button>

          <button type="button" role="menuitem" onClick={() => handleAction(onHistory)}>
            <Clock3 size={19} color="#94A3B8" />
            История версий
          </button>

          <button type="button" role="menuitem" className={styles.actions__delete} onClick={() => handleAction(onDelete)}>
            <Trash2 size={19} color="#E11D48" />
            Удалить
          </button>
        </div>
      )}
    </div>
  );
}