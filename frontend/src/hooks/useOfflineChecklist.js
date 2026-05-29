import { useEffect } from 'react';
import { useChecklist } from '../context/ChecklistContext';

const STORAGE_KEY = 'travel-checklist-checked';

// Хук для синхронизации состояния галочек с localStorage
export function useOfflineChecklist() {
    const { items, checkedState, setItems, toggleItem } = useChecklist();

    // При изменении items синхронизируем начальное состояние из localStorage
    useEffect(() => {
        if (items.length > 0) {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    // Сливаем сохранённые состояния только для существующих предметов
                    setItems(items.map(item => ({
                        ...item,
                        is_checked: parsed[item.name] || false
                    })));
                } catch (e) {
                    console.error('Ошибка чтения localStorage', e);
                }
            }
        }
    }, [items.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

    // Сохраняем checkedState в localStorage при каждом изменении
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedState));
    }, [checkedState]);

    return { items, checkedState, toggleItem };
}