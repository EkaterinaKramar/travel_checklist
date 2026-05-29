// Правила для генерации умного чеклиста
// Параметры: { country, month, duration, type, people }

const BASE_ITEMS = [
    'Паспорт',
    'Билеты',
    'Страховка',
    'Деньги/карты',
    'Телефон и зарядное устройство',
    'Аптечка',
];

const RULES = [
    // Правила по стране и месяцу (примеры)
    {
        condition: (params) => params.country.toLowerCase() === 'таиланд' && params.month === 'январь',
        items: ['Шорты', 'Панама', 'Купальник']
    },
    {
        condition: (params) => params.country.toLowerCase() === 'таиланд',
        items: ['Солнцезащитный крем', 'Москитная сетка']
    },
    {
        condition: (params) => params.type === 'пляжный',
        items: ['Купальник/плавки', 'Пляжное полотенце', 'Солнцезащитные очки']
    },
    {
        condition: (params) => params.type === 'горный',
        items: ['Треккинговые ботинки', 'Теплая куртка', 'Фонарик']
    },
    {
        condition: (params) => params.type === 'городской',
        items: ['Удобная обувь', 'Карта города', 'Зонт']
    },
    {
        condition: (params) => parseInt(params.duration) > 7,
        items: ['Дополнительная одежда', 'Книга/планшет']
    },
    {
        condition: (params) => parseInt(params.people) > 2,
        items: ['Групповая аптечка', 'Рации (опционально)']
    }
];

/**
 * Генерирует массив названий предметов на основе параметров поездки.
 * @param {object} params - { country, month, duration, type, people }
 * @returns {string[]} список уникальных предметов
 */
export function generateChecklist(params) {
    let items = [...BASE_ITEMS];

    RULES.forEach(rule => {
        if (rule.condition(params)) {
            items.push(...rule.items);
        }
    });

    // Убираем дубликаты, сохраняя порядок
    return [...new Set(items)];
}