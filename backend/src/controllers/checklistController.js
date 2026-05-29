// backend/src/controllers/checklistController.js

const db = require('../config/db');

// Сохранение нового чеклиста
exports.saveChecklist = async (req, res, next) => {
    const { trip_params, items } = req.body;
    const userId = req.userId;

    if (!trip_params || !items || !Array.isArray(items)) {
        return res.status(400).json({ message: 'trip_params и массив items обязательны' });
    }

    try {
        // Создаём запись чеклиста
        const result = await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO checklists (user_id, trip_params) VALUES (?, ?)',
                [userId, JSON.stringify(trip_params)],
                function (err) {
                    if (err) reject(err);
                    resolve(this.lastID);
                }
            );
        });
        const checklistId = result;

        // Вставляем элементы чеклиста
        const stmt = db.prepare('INSERT INTO checklist_items (checklist_id, item_name, is_checked) VALUES (?, ?, ?)');
        for (const item of items) {
            await new Promise((resolve, reject) => {
                stmt.run(
                    [checklistId, item.name, item.is_checked ? 1 : 0],
                    (err) => {
                        if (err) reject(err);
                        resolve();
                    }
                );
            });
        }
        stmt.finalize();

        res.status(201).json({
            message: 'Чеклист сохранён',
            checklistId: checklistId,
        });
    } catch (err) {
        next(err);
    }
};

// Получение всех чеклистов пользователя (краткая информация)
exports.getUserChecklists = async (req, res, next) => {
    const userId = req.userId;
    try {
        const checklists = await new Promise((resolve, reject) => {
            db.all(
                'SELECT id, trip_params, created_at FROM checklists WHERE user_id = ? ORDER BY created_at DESC',
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    resolve(rows);
                }
            );
        });

        const result = checklists.map((cl) => ({
            id: cl.id,
            trip_params: JSON.parse(cl.trip_params),
            created_at: cl.created_at,
        }));

        res.json({ checklists: result });
    } catch (err) {
        next(err);
    }
};

// Получение одного чеклиста со всеми пунктами
exports.getChecklistById = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.userId;

    try {
        const checklist = await new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM checklists WHERE id = ? AND user_id = ?',
                [id, userId],
                (err, row) => {
                    if (err) reject(err);
                    resolve(row);
                }
            );
        });

        if (!checklist) {
            return res.status(404).json({ message: 'Чеклист не найден' });
        }

        const items = await new Promise((resolve, reject) => {
            db.all(
                'SELECT * FROM checklist_items WHERE checklist_id = ?',
                [id],
                (err, rows) => {
                    if (err) reject(err);
                    resolve(rows);
                }
            );
        });

        res.json({
            checklist: {
                id: checklist.id,
                trip_params: JSON.parse(checklist.trip_params),
                items: items.map((item) => ({
                    id: item.id,
                    name: item.item_name,
                    is_checked: item.is_checked === 1,
                })),
                created_at: checklist.created_at,
            },
        });
    } catch (err) {
        next(err);
    }
};

// Обновление состояния галочек у элементов чеклиста
exports.updateChecklistItems = async (req, res, next) => {
    const { id } = req.params;
    const { items } = req.body;
    const userId = req.userId;

    if (!items || !Array.isArray(items)) {
        return res.status(400).json({ message: 'Массив items обязателен' });
    }

    try {
        // Проверяем, принадлежит ли чеклист пользователю
        const checklist = await new Promise((resolve, reject) => {
            db.get(
                'SELECT id FROM checklists WHERE id = ? AND user_id = ?',
                [id, userId],
                (err, row) => {
                    if (err) reject(err);
                    resolve(row);
                }
            );
        });

        if (!checklist) {
            return res.status(404).json({ message: 'Чеклист не найден' });
        }

        // Обновляем каждый item
        const stmt = db.prepare(
            'UPDATE checklist_items SET is_checked = ? WHERE id = ? AND checklist_id = ?'
        );
        for (const item of items) {
            await new Promise((resolve, reject) => {
                stmt.run(
                    [item.is_checked ? 1 : 0, item.id, id],
                    (err) => {
                        if (err) reject(err);
                        resolve();
                    }
                );
            });
        }
        stmt.finalize();

        res.json({ message: 'Состояние чеклиста обновлено' });
    } catch (err) {
        next(err);
    }
};

// Удаление чеклиста
exports.deleteChecklist = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.userId;

    try {
        // Проверяем, принадлежит ли чеклист пользователю
        const checklist = await new Promise((resolve, reject) => {
            db.get(
                'SELECT id FROM checklists WHERE id = ? AND user_id = ?',
                [id, userId],
                (err, row) => {
                    if (err) reject(err);
                    resolve(row);
                }
            );
        });

        if (!checklist) {
            return res.status(404).json({ message: 'Чеклист не найден' });
        }

        // Удаляем элементы чеклиста
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM checklist_items WHERE checklist_id = ?', [id], (err) => {
                if (err) reject(err);
                resolve();
            });
        });

        // Удаляем сам чеклист
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM checklists WHERE id = ?', [id], (err) => {
                if (err) reject(err);
                resolve();
            });
        });

        res.json({ message: 'Чеклист удалён' });
    } catch (err) {
        next(err);
    }
};

// (опционально) Получение последнего чеклиста пользователя
exports.getLatestChecklist = async (req, res, next) => {
    const userId = req.userId;
    try {
        const checklist = await new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM checklists WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    resolve(row);
                }
            );
        });

        if (!checklist) {
            return res.json({ checklist: null });
        }

        const items = await new Promise((resolve, reject) => {
            db.all(
                'SELECT * FROM checklist_items WHERE checklist_id = ?',
                [checklist.id],
                (err, rows) => {
                    if (err) reject(err);
                    resolve(rows);
                }
            );
        });

        res.json({
            checklist: {
                id: checklist.id,
                trip_params: JSON.parse(checklist.trip_params),
                items: items.map((i) => ({
                    id: i.id,
                    name: i.item_name,
                    is_checked: i.is_checked === 1,
                })),
                created_at: checklist.created_at,
            },
        });
    } catch (err) {
        next(err);
    }
};