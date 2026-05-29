const express = require('express');
const router = express.Router();
const checklistController = require('../controllers/checklistController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, checklistController.saveChecklist);
router.get('/', authMiddleware, checklistController.getUserChecklists);      // список всех чеклистов
router.get('/latest', authMiddleware, checklistController.getLatestChecklist); // (опционально)
router.get('/:id', authMiddleware, checklistController.getChecklistById);   // <-- этот маршрут важен
router.put('/:id/items', authMiddleware, checklistController.updateChecklistItems);
router.delete('/:id', authMiddleware, checklistController.deleteChecklist);

module.exports = router;