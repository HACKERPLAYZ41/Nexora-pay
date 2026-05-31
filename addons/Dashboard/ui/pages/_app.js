import '../styles/globals.css';
import { createContext, useState, useEffect, useContext } from 'react';
import { useRouter } from 'next/router';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function MyApp({ Component, pageProps }) {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const stored = localStorage.getItem('jwt_token');
        if (stored) {
            try {
                const payload = JSON.parse(atob(stored.split('.')[1]));
                setToken(stored);
                setUser(payload);
            } catch (err) {
                console.error('Failed to decode token', err);
                localStorage.removeItem('jwt_token');
            }
        }
        setLoading(false);
    }, []);

    const login = (newToken) => {
        localStorage.setItem('jwt_token', newToken);
        try {
            const payload = JSON.parse(atob(newToken.split('.')[1]));
            setToken(newToken);
            setUser(payload);
            router.push('/dashboard');
        } catch (err) {
            console.error('Login failed', err);
        }
    };

    const logout = () => {
        localStorage.removeItem('jwt_token');
        setToken(null);
        setUser(null);
        router.push('/');
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, loading }}>
            <Component {...pageProps} />
        </AuthContext.Provider>
    );
}

export default MyApp;
