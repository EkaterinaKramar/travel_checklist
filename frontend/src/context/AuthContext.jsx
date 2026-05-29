import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));

    useEffect(() => {
        if (token) {
            // Восстанавливаем email из localStorage
            const email = localStorage.getItem('userEmail');
            if (email) {
                setUser({ email });
            } else {
                // Если вдруг email отсутствует, можно попытаться декодировать токен
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    setUser({ email: payload.email || 'Пользователь' });
                } catch {
                    setUser(null);
                }
            }
        } else {
            setUser(null);
        }
    }, [token]);

    const login = (newToken, email) => {
        localStorage.setItem('token', newToken);
        localStorage.setItem('userEmail', email);   // <-- сохраняем email
        setToken(newToken);
        setUser({ email });
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');        // <-- удаляем email
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};