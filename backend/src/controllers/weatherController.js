const weatherProxy = require('../services/weatherProxy');

exports.getWeather = async (req, res, next) => {
    const city = req.params.city;
    const date = req.query.date;  // YYYY-MM-DD или ничего

    if (!city) return res.status(400).json({ message: 'Город обязателен' });

    try {
        let data;
        if (date) {
            data = await weatherProxy.fetchDailyForecast(city, date);
        } else {
            data = await weatherProxy.fetchWeather(city);
        }
        res.json(data);
    } catch (err) {
        if (err.message.includes('вне доступного прогноза')) {
            return res.status(422).json({ message: err.message });
        }
        next(err);
    }
};