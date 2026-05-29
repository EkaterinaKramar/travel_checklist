// frontend/src/pages/ChecklistPage.jsx

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { checklistAPI, weatherAPI } from '../services/api';
import {
    getLocalChecklistById,
    getLocalCheckedState,
    updateLocalCheckedState,
    deleteLocalChecklist
} from '../services/localChecklistService';
import { useAuth } from '../context/AuthContext';
import ChecklistItem from '../components/ChecklistItem';

const MONTHS = [
    'январь','февраль','март','апрель','май','июнь',
    'июль','август','сентябрь','октябрь','ноябрь','декабрь'
];
export default function ChecklistPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [items, setItems] = useState([]);
    const [checkedState, setCheckedState] = useState({});
    const [tripParams, setTripParams] = useState(null);
    const [weather, setWeather] = useState(null);
    const [weatherError, setWeatherError] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

    const syncTimer = useRef(null);
    const isLocal = id?.startsWith('local_');

    // Загрузка чеклиста
    useEffect(() => {
        if (!id) return;
        if (isLocal) {
            setLoading(true);
            const checklist = getLocalChecklistById(id);
            if (checklist) {
                setTripParams(checklist.trip_params);
                setItems(checklist.items);
                setCheckedState(getLocalCheckedState(id));
            } else {
                setStatus('Чеклист не найден');
            }
            setLoading(false);
        } else if (user) {
            setLoading(true);
            checklistAPI.getChecklistById(id)
                .then(res => {
                    const { trip_params, items: serverItems } = res.data.checklist;
                    setTripParams(trip_params);
                    const state = {};
                    serverItems.forEach(item => { state[item.id] = item.is_checked; });
                    setCheckedState(state);
                    setItems(serverItems);
                })
                .catch(err => {
                    console.error('Ошибка загрузки', err);
                    setStatus('Не удалось загрузить чеклист');
                })
                .finally(() => setLoading(false));
        }
    }, [id, user, isLocal]);

    // Определяем дату поездки и запрашиваем погоду, если возможно
    useEffect(() => {
        if (!tripParams?.city || !tripParams.month) return;

        const now = new Date();
        const currentMonth = now.getMonth(); // 0-11
        const monthIndex = MONTHS.indexOf(tripParams.month.toLowerCase());
        if (monthIndex === -1) return;

        // Определяем год поездки
        let year = now.getFullYear();
        if (monthIndex < currentMonth) year++;      // месяц уже прошёл → следующий год
        const tripDate = new Date(year, monthIndex, 1);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((tripDate - today) / (1000 * 60 * 60 * 24));

        // Если поездка в текущем месяце – показываем текущую погоду
        if (monthIndex === currentMonth) {
            setWeatherError('');
            weatherAPI.get(tripParams.city)
                .then(res => setWeather(res.data))
                .catch(() => {
                    setWeatherError('Не удалось получить погоду');
                    setWeather(null);
                });
            return;
        }

        // Если будущий месяц в пределах 16 дней – запрашиваем прогноз на дату
        if (diffDays > 0 && diffDays <= 16) {
            setWeatherError('');
            const dateStr = tripDate.toISOString().split('T')[0];
            weatherAPI.get(tripParams.city, dateStr)
                .then(res => setWeather(res.data))
                .catch(() => {
                    setWeatherError('Погода на дату поездки недоступна');
                    setWeather(null);
                });
        } else {
            // Слишком далеко или прошлое – не показываем погоду
            setWeather(null);
            setWeatherError('');
        }
    }, [tripParams]);

    const toggleItem = useCallback((itemId) => {
        setCheckedState(prev => {
            const newState = { ...prev, [itemId]: !prev[itemId] };
            if (isLocal) {
                updateLocalCheckedState(id, newState);
            } else if (user) {
                clearTimeout(syncTimer.current);
                syncTimer.current = setTimeout(() => {
                    const updatedItems = items.map(item => ({
                        id: item.id,
                        name: item.name,
                        is_checked: newState[item.id] ?? false,
                    }));
                    checklistAPI.updateItems(id, updatedItems)
                        .then(() => setStatus('Изменения сохранены'))
                        .catch(() => setStatus('Ошибка сохранения'));
                }, 600);
            }
            return newState;
        });
    }, [items, id, isLocal, user]);

    const handleDelete = async () => {
        if (!window.confirm('Удалить этот чеклист?')) return;
        if (isLocal) {
            deleteLocalChecklist(id);
            navigate('/checklists');
        } else {
            try {
                await checklistAPI.deleteChecklist(id);
                navigate('/checklists');
            } catch (err) {
                alert('Ошибка удаления');
            }
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', marginTop: '2rem' }}>Загрузка...</div>;
    }

    const completed = Object.values(checkedState).filter(Boolean).length;
    const total = items.length;

    return (
        <div style={{ maxWidth: '600px', margin: '20px auto', padding: '0 20px' }}>
            <h2>Ваш чеклист</h2>
            {items.length === 0 && <p>Чеклист пуст.</p>}
            {items.map(item => (
                <ChecklistItem
                    key={item.id}
                    item={item}
                    checked={checkedState[item.id] || false}
                    onToggle={() => toggleItem(item.id)}
                />
            ))}
            <div className="progress">Прогресс: {completed}/{total}</div>
            {status && <p style={{ color: 'green' }}>{status}</p>}

            {/* Погода */}
            {weather && (
                <div style={{ marginTop: '30px' }}>
                    <div style={{
                        padding: '20px',
                        background: '#f0f8ff',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '3rem' }}>{weather.current_condition[0].weatherEmoji}</div>
                        <h2>{weather.city}{weather.country ? `, ${weather.country}` : ''}</h2>
                        <p style={{ fontSize: '2rem', margin: '10px 0' }}>{weather.current_condition[0].temp_C}°C</p>
                        <p>{weather.current_condition[0].weatherDesc[0].value}</p>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '15px', flexWrap: 'wrap' }}>
                            {weather.current_condition[0].feelsLike_C !== '—' && (
                                <div>Ощущается: {weather.current_condition[0].feelsLike_C}°C</div>
                            )}
                            {weather.current_condition[0].humidity !== '—' && (
                                <div>Влажность: {weather.current_condition[0].humidity}%</div>
                            )}
                            {weather.current_condition[0].windSpeed !== '—' && (
                                <div>Ветер: {weather.current_condition[0].windSpeed} км/ч</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Кнопка удаления в самом низу */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '30px' }}>
                <button
                    onClick={handleDelete}
                    style={{
                        background: '#e53935',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '10px 24px',
                        fontSize: '1rem',
                        cursor: 'pointer'
                    }}
                >
                    Удалить чеклист
                </button>
            </div>
        </div>
    );
}