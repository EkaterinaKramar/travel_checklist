import { createContext, useContext, useState } from 'react';

const ChecklistContext = createContext();

export const useChecklist = () => useContext(ChecklistContext);

export const ChecklistProvider = ({ children }) => {
    const [items, setItems] = useState([]); // массив объектов { name, ... }
    const [checkedState, setCheckedState] = useState({}); // { itemName: true/false }

    const setChecklistItems = (newItems) => {
        const names = newItems.map(item => typeof item === 'string' ? item : item.name);
        setItems(names.map(name => ({ name, is_checked: checkedState[name] || false })));
        // Инициализируем checkedState для новых предметов
        setCheckedState(prev => {
            const updated = { ...prev };
            names.forEach(name => {
                if (!(name in updated)) updated[name] = false;
            });
            return updated;
        });
    };

    const toggleItem = (itemName) => {
        setCheckedState(prev => ({ ...prev, [itemName]: !prev[itemName] }));
    };

    // Преобразование для сохранения в БД
    const getItemsForSave = () => {
        return items.map(item => ({
            name: item.name,
            is_checked: checkedState[item.name] || false
        }));
    };

    return (
        <ChecklistContext.Provider value={{ items, setItems: setChecklistItems, checkedState, toggleItem, getItemsForSave }}>
            {children}
        </ChecklistContext.Provider>
    );
};