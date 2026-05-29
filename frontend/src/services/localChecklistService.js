const STORAGE_KEY = 'local_checklists'; // массив чеклистов
const CHECKED_KEY_PREFIX = 'local_checked_'; // состояния галочек для каждого чеклиста

// Получить все локальные чеклисты
export function getLocalChecklists() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
}

// Сохранить новый чеклист
export function saveLocalChecklist(tripParams, items) {
    const checklists = getLocalChecklists();
    const id = 'local_' + Date.now();
    const newChecklist = {
        id,
        trip_params: tripParams,
        items: items.map((item, idx) => ({
            id: `litem_${idx}_${Date.now()}`, // локальный id элемента
            name: item.name,
            is_checked: false,
        })),
        created_at: new Date().toISOString(),
    };
    checklists.push(newChecklist);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checklists));
    // Инициализируем состояние галочек
    const initialState = {};
    newChecklist.items.forEach(item => { initialState[item.id] = false; });
    localStorage.setItem(CHECKED_KEY_PREFIX + id, JSON.stringify(initialState));
    return newChecklist;
}

// Получить конкретный локальный чеклист по id
export function getLocalChecklistById(id) {
    const checklists = getLocalChecklists();
    return checklists.find(cl => cl.id === id) || null;
}

// Получить состояние галочек для чеклиста
export function getLocalCheckedState(checklistId) {
    const raw = localStorage.getItem(CHECKED_KEY_PREFIX + checklistId);
    return raw ? JSON.parse(raw) : {};
}

// Обновить состояние галочек
export function updateLocalCheckedState(checklistId, newState) {
    localStorage.setItem(CHECKED_KEY_PREFIX + checklistId, JSON.stringify(newState));
}

export function deleteLocalChecklist(id) {
    const checklists = getLocalChecklists().filter(cl => cl.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checklists));
    localStorage.removeItem(CHECKED_KEY_PREFIX + id);
}