import { createContext, useState, useEffect, type ReactNode, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';

interface User {
    sub: string;
    role: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string) => void;
    logout: () => void;
    isAuthenticated: boolean;
    role: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [token, setToken] = useState<string | null>(sessionStorage.getItem('token'));
    const [user, setUser] = useState<User | null>(() => {
        const storedToken = sessionStorage.getItem('token');
        if (storedToken) {
            try {
                return jwtDecode<User>(storedToken);
            } catch (error) {
                console.error("Invalid token", error);
                sessionStorage.removeItem('token');
                return null;
            }
        }
        return null;
    });

    useEffect(() => {
        if (token) {
            try {
                const decoded = jwtDecode<User>(token);
                setUser(decoded);
            } catch (error) {
                console.error("Invalid token", error);
                logout();
            }
        } else {
            setUser(null);
        }
    }, [token]);

    const login = (newToken: string) => {
        sessionStorage.setItem('token', newToken);
        setToken(newToken);
        try {
            const decoded = jwtDecode<User>(newToken);
            setUser(decoded);
        } catch (error) {
            console.error("Invalid token during login", error);
        }
    };

    const logout = () => {
        sessionStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            login,
            logout,
            isAuthenticated: !!user,
            role: user?.role || null
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
