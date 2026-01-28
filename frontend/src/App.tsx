import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ItemListPage from './pages/ItemListPage';
import ItemFormPage from './pages/ItemFormPage';
import VendorListPage from './pages/VendorListPage';
import VendorFormPage from './pages/VendorFormPage';
import InventoryPage from './pages/InventoryPage';
import PurchaseOrderListPage from './pages/PurchaseOrderListPage';
import PurchaseOrderFormPage from './pages/PurchaseOrderFormPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import Layout from './components/Layout';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}

function App() {
    const { user } = useAuth();

    return (
        <Routes>
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />

            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Layout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<DashboardPage />} />
                <Route path="items" element={<ItemListPage />} />
                <Route path="items/new" element={<ItemFormPage />} />
                <Route path="items/:id/edit" element={<ItemFormPage />} />
                <Route path="vendors" element={<VendorListPage />} />
                <Route path="vendors/new" element={<VendorFormPage />} />
                <Route path="vendors/:id/edit" element={<VendorFormPage />} />
                <Route path="inventory" element={<InventoryPage />} />
                <Route path="purchase-orders" element={<PurchaseOrderListPage />} />
                <Route path="purchase-orders/new" element={<PurchaseOrderFormPage />} />
                <Route path="purchase-orders/:id/edit" element={<PurchaseOrderFormPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<SettingsPage />} />
            </Route>
        </Routes>
    );
}

export default App;
