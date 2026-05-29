const express = require('express');
const router = express.Router();
const weatherController = require('../controllers/weatherController');
const geoController = require('../controllers/geoController');  // <-- новый импорт

router.get('/:city', weatherController.getWeather);
router.get('/geo/:city', geoController.getCountryByCity);       // <-- новый маршрут

module.exports = router;