// backend/src/services/weatherProxy.js
const https = require('https');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error('Ответ не является JSON'));
                }
            });
        }).on('error', reject);
    });
}

function getWeatherEmoji(code) {
    const emojis = {
        0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
        45: '🌫️', 48: '🌫️',
        51: '🌦️', 53: '🌦️', 55: '🌧️',
        61: '🌧️', 63: '🌧️', 65: '🌧️',
        71: '❄️', 73: '❄️', 75: '❄️',
        80: '🌧️', 95: '⛈️',
    };
    return emojis[code] || '🌡️';
}

function getWeatherDescription(code) {
    const descriptions = {
        0: 'Ясно', 1: 'Малооблачно', 2: 'Переменная облачность', 3: 'Пасмурно',
        45: 'Туман', 48: 'Изморозь',
        51: 'Мелкий дождь', 53: 'Дождь', 55: 'Сильный дождь',
        61: 'Дождь', 63: 'Умеренный дождь', 65: 'Ливень',
        71: 'Снег', 73: 'Снег', 75: 'Сильный снег',
        80: 'Ливень', 95: 'Гроза',
    };
    return descriptions[code] || 'Неизвестно';
}

// Текущая погода
exports.fetchWeather = async (city) => {
    const cached = cache.get(city);
    if (cached) return cached;

    try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru`;
        const geoData = await fetchJson(geoUrl);
        if (!geoData.results || geoData.results.length === 0) throw new Error('Город не найден');

        const { latitude, longitude, name, country } = geoData.results[0];
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m,apparent_temperature,windspeed_10m&timezone=auto`;
        const weatherData = await fetchJson(weatherUrl);
        const current = weatherData.current_weather;
        if (!current) throw new Error('Нет данных о текущей погоде');

        const now = new Date();
        const currentHourISO = now.toISOString().substring(0, 13) + ':00';
        const timeIndex = weatherData.hourly?.time?.indexOf(currentHourISO);

        const humidity = (timeIndex !== -1 && weatherData.hourly?.relativehumidity_2m) ? weatherData.hourly.relativehumidity_2m[timeIndex] : '—';
        const feelsLike = (timeIndex !== -1 && weatherData.hourly?.apparent_temperature) ? weatherData.hourly.apparent_temperature[timeIndex] : current.temperature;
        const windSpeed = (timeIndex !== -1 && weatherData.hourly?.windspeed_10m) ? weatherData.hourly.windspeed_10m[timeIndex] : current.windspeed;

        const result = {
            city: name,
            country: country || '',
            current_condition: [{
                temp_C: current.temperature,
                feelsLike_C: feelsLike,
                humidity: humidity,
                windSpeed: windSpeed,
                weatherCode: current.weathercode,
                weatherDesc: [{ value: getWeatherDescription(current.weathercode) }],
                weatherEmoji: getWeatherEmoji(current.weathercode),
            }]
        };
        cache.set(city, result);
        return result;
    } catch (err) {
        console.error(`[weatherProxy] Ошибка для ${city}:`, err.message);
        throw err;
    }
};

// Прогноз на конкретную дату или текущая погода, если дата = сегодня
exports.fetchDailyForecast = async (city, date) => {
    try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru`;
        const geoData = await fetchJson(geoUrl);
        if (!geoData.results || geoData.results.length === 0) throw new Error('Город не найден');

        const { latitude, longitude, name, country } = geoData.results[0];

        const targetDate = new Date(date + 'T00:00:00');
        const today = new Date();
        today.setHours(0,0,0,0);
        const diffDays = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24));

        // Если сегодня — возвращаем текущую погоду
        if (diffDays === 0) {
            return exports.fetchWeather(city);
        }

        // Если в пределах прогноза (1–16 дней)
        if (diffDays > 0 && diffDays <= 16) {
            const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,weathercode,windspeed_10m_max&start_date=${date}&end_date=${date}&timezone=auto`;
            const forecastData = await fetchJson(forecastUrl);
            if (!forecastData.daily || !forecastData.daily.temperature_2m_max) throw new Error('Нет данных прогноза');

            const maxTemp = forecastData.daily.temperature_2m_max[0];
            const weatherCode = forecastData.daily.weathercode[0];
            const windSpeed = forecastData.daily.windspeed_10m_max?.[0] ?? '—';

            return {
                city: name,
                country: country || '',
                current_condition: [{
                    temp_C: maxTemp,
                    feelsLike_C: '—',
                    humidity: '—',
                    windSpeed: windSpeed,
                    weatherCode: weatherCode,
                    weatherDesc: [{ value: getWeatherDescription(weatherCode) }],
                    weatherEmoji: getWeatherEmoji(weatherCode),
                }]
            };
        }

        // Вне диапазона
        throw new Error('Дата вне доступного прогноза');
    } catch (err) {
        console.error(`[weatherProxy] Ошибка прогноза для ${city} на ${date}:`, err.message);
        throw err;
    }
};

// Определение страны по городу
exports.getCountryByCity = async (city) => {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru`;
    const geoData = await fetchJson(url);
    if (!geoData.results || geoData.results.length === 0) throw new Error('Город не найден');
    return {
        country: geoData.results[0].country || '',
        city: geoData.results[0].name,
    };
};