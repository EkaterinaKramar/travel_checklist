const weatherProxy = require('../services/weatherProxy');

exports.getCountryByCity = async (req, res, next) => {
    try {
        const data = await weatherProxy.getCountryByCity(req.params.city);
        res.json(data);
    } catch (err) {
        next(err);
    }
};