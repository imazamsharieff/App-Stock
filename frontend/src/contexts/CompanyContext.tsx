import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface Company {
    id: string;
    name: string;
    code: string;
    role: string;
}

interface CompanyContextType {
    selectedCompany: Company | null;
    setSelectedCompany: (company: Company) => void;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export function CompanyProvider({ children }: { children: ReactNode }) {
    const { companies } = useAuth();
    const [selectedCompany, setSelectedCompanyState] = useState<Company | null>(null);

    useEffect(() => {
        if (companies.length > 0) {
            const savedCompanyId = localStorage.getItem('selectedCompanyId');
            const company = savedCompanyId
                ? companies.find(c => c.id === savedCompanyId) || companies[0]
                : companies[0];

            setSelectedCompanyState(company);
            localStorage.setItem('selectedCompanyId', company.id);
        }
    }, [companies]);

    const setSelectedCompany = (company: Company) => {
        setSelectedCompanyState(company);
        localStorage.setItem('selectedCompanyId', company.id);
        // Reload the page to refresh all data with new company context
        window.location.reload();
    };

    return (
        <CompanyContext.Provider value={{ selectedCompany, setSelectedCompany }}>
            {children}
        </CompanyContext.Provider>
    );
}

export function useCompany() {
    const context = useContext(CompanyContext);
    if (context === undefined) {
        throw new Error('useCompany must be used within a CompanyProvider');
    }
    return context;
}
