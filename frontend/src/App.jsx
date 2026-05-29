// frontend/src/App.jsx
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import TripForm from './pages/TripForm';
import ChecklistPage from './pages/ChecklistPage';
import ChecklistsList from './pages/ChecklistsList';

function App() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <div className="app">
            <header className="app-header">
                <h1>Умный чеклист путешественника</h1>
                <nav>
                    <Link to="/">Главная</Link>
                    {user ? (
                        <>
                            <Link to="/checklists">Мои чеклисты</Link>
                            <button onClick={handleLogout}>Выйти</button>
                        </>
                    ) : (
                        <>
                            <Link to="/checklists">Мои чеклисты</Link>
                            <Link to="/login">Вход</Link>
                            <Link to="/register">Регистрация</Link>
                        </>
                    )}
                </nav>
            </header>
            <main>
                <Routes>
                    <Route path="/" element={<TripForm />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/checklist" element={<ChecklistPage />} />
                    <Route path="/checklist/:id" element={<ChecklistPage />} />
                    <Route path="/checklists" element={<ChecklistsList />} />
                </Routes>
            </main>
        </div>
    );
}

export default App;