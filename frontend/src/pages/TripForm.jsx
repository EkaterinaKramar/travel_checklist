// frontend/src/pages/TripForm.jsx

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { checklistAPI, weatherAPI } from '../services/api';
import { saveLocalChecklist } from '../services/localChecklistService';
import { generateChecklist } from '../utils/rules-engine';
import Button from '../components/Button';
import Input from '../components/Input';

export default function TripForm() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [country, setCountry] = useState('');
    const [city, setCity] = useState('');
    const [month, setMonth] = useState('Январь');
    const [duration, setDuration] = useState(7);
    const [type, setType] = useState('Пляжный');
    const [people, setPeople] = useState(1);
    const [geoLoading, setGeoLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const months = ['Январь','Февраль','Март','Апрель','Май','Июнь',
        'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    const tripTypes = ['Пляжный', 'Горный', 'Городской', 'Круиз', 'Экскурсионный'];

    // Автоматическое определение страны по городу с задержкой 600 мс
    useEffect(() => {
        if (!city.trim()) {
            setCountry('');
            return;
        }
        const timer = setTimeout(async () => {
            setGeoLoading(true);
            try {
                const res = await weatherAPI.getGeo(city.trim());
                setCountry(res.data.country || '');
            } catch (e) {
                console.error('Не удалось определить страну');
            } finally {
                setGeoLoading(false);
            }
        }, 600);
        return () => clearTimeout(timer);
    }, [city]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const params = {
            country: country.trim(),
            city: city.trim(),
            month,
            duration: Number(duration),
            type,
            people: Number(people),
        };

        const items = generateChecklist(params).map(name => ({ name, is_checked: false }));

        if (!user) {
            // Сохраняем локально
            const newChecklist = saveLocalChecklist(params, items);
            navigate(`/checklist/${newChecklist.id}`);
            return;
        }

        // Сохраняем на сервер
        setSaving(true);
        try {
            const res = await checklistAPI.save(params, items);
            navigate(`/checklist/${res.data.checklistId}`);
        } catch (err) {
            const msg = err.response?.data?.message || err.message;
            setError('Ошибка сохранения: ' + msg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{ maxWidth: '400px', margin: '2rem auto', textAlign: 'left' }}>
            <div style={{ textAlign: 'center' }}>
                <h2>Параметры поездки</h2>
            </div>
            {!user && (
                <p style={{ color: '#1976d2', textAlign: 'center' }}>
                    Войдите, чтобы сохранять чеклисты на сервере
                </p>
            )}
            {error && <p style={{ color: 'red' }}>{error}</p>}

            <Input
                label="Город"
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                required
            />

            <Input
                label="Страна"
                type="text"
                value={country || (geoLoading ? 'Определяется...' : '')}
                readOnly
                placeholder="Заполнится автоматически"
            />

            <label>Месяц</label>
            <select value={month} onChange={e => setMonth(e.target.value)}>
                {months.map(m => <option key={m} value={m}>{m}</option>)}
            </select>

            <Input
                label="Длительность (дней)"
                type="number"
                value={duration}
                onChange={e => setDuration(e.target.value)}
                min="1"
                required
            />

            <label>Тип поездки</label>
            <select value={type} onChange={e => setType(e.target.value)}>
                {tripTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <Input
                label="Количество человек"
                type="number"
                value={people}
                onChange={e => setPeople(e.target.value)}
                min="1"
                required
            />

            <Button type="submit" disabled={saving}>
                {saving ? 'Сохранение...' : 'Сгенерировать чеклист'}
            </Button>
        </form>
    );
}