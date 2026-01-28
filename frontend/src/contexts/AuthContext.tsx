import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isGlobalAdmin: boolean;
}

interface Company {
    id: string;
    name: string;
    code: string;
    role: string;
}

interface AuthContextType {
    user: User | null;
    companies: Company[];
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            refreshUser();
        } else {
            setLoading(false);
        }
    }, []);

    const refreshUser = async () => {
        try {
            const response = await api.get('/auth/me');
            setUser(response.data.data.user);
            setCompanies(response.data.data.companies);

            // Set default company if not set
            const selectedCompanyId = localStorage.getItem('selectedCompanyId');
            if (!selectedCompanyId && response.data.data.companies.length > 0) {
                localStorage.setItem('selectedCompanyId', response.data.data.companies[0].id);
            }
        } catch (error) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        } finally {
            setLoading(false);
        }
    };

    const login = async (email: string, password: string) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const { token, user: userData, companies: userCompanies } = response.data.data;

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(userData));

            setUser(userData);
            setCompanies(userCompanies);

            // Set default company
            if (userCompanies.length > 0) {
                localStorage.setItem('selectedCompanyId', userCompanies[0].id);
            }

            toast.success('Login successful!');
        } catch (error: any) {
            const message = error.response?.data?.message || 'Login failed';
            toast.error(message);
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('selectedCompanyId');
        setUser(null);
        setCompanies([]);
        toast.success('Logged out successfully');
    };

    return (
        <AuthContext.Provider value={{ user, companies, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
