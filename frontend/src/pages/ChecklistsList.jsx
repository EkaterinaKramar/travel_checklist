// frontend/src/pages/ChecklistsList.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { checklistAPI } from '../services/api';
import { getLocalChecklists, deleteLocalChecklist } from '../services/localChecklistService';
import { useAuth } from '../context/AuthContext';

export default function ChecklistsList() {
    const [checklists, setChecklists] = useState([]);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        if (user) {
            checklistAPI.getUserChecklists()
                .then(res => setChecklists(res.data.checklists))
                .catch(err => console.error('Ошибка загрузки списка', err));
        } else {
            const local = getLocalChecklists();
            local.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            setChecklists(local);
        }
    }, [user]);

    const handleDelete = async (e, checklistId) => {
        e.stopPropagation();
        if (!window.confirm('Удалить этот чеклист?')) return;
        if (user) {
            try {
                await checklistAPI.deleteChecklist(checklistId);
                setChecklists(prev => prev.filter(cl => cl.id !== checklistId));
            } catch (err) {
                alert('Ошибка удаления');
            }
        } else {
            deleteLocalChecklist(checklistId);
            setChecklists(prev => prev.filter(cl => cl.id !== checklistId));
        }
    };

    if (checklists.length === 0) {
        return (
            <div style={{ maxWidth: '600px', margin: '20px auto', textAlign: 'center' }}>
                <h2>Мои чеклисты</h2>
                <p>Нет сохранённых чеклистов</p>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '600px', margin: '20px auto' }}>
            <h2>Мои чеклисты</h2>
            {checklists.map(cl => (
                <div
                    key={cl.id}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        background: 'white',
                        borderRadius: '8px',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                        padding: '12px 16px',
                        margin: '8px 0',
                    }}
                >
                    {/* Основная область клика — переход на чеклист */}
                    <div
                        onClick={() => navigate(`/checklist/${cl.id}`)}
                        style={{ flex: 1, cursor: 'pointer' }}
                    >
                        <strong>{cl.trip_params.city || cl.trip_params.country || 'Без названия'}</strong>
                        <div style={{ fontSize: '0.9rem', color: '#666' }}>
                            {cl.trip_params.type} · {cl.trip_params.duration} дн.
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#999', marginTop: '4px' }}>
                            {new Date(cl.created_at).toLocaleDateString()}
                        </div>
                    </div>

                    {/* Компактная кнопка удаления справа */}
                    <button
                        onClick={(e) => handleDelete(e, cl.id)}
                        title="Удалить чеклист"
                        style={{
                            marginLeft: '12px',
                            background: 'none',
                            border: '1px solid #ddd',
                            borderRadius: '6px',
                            width: '32px',
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#999',
                            fontSize: '1.2rem',
                            lineHeight: 1,
                            padding: 0,
                            flexShrink: 0,
                        }}
                    >
                        ✕
                    </button>
                </div>
            ))}
        </div>
    );
}