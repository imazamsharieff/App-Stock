import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    Users,
    Warehouse,
    FileText,
    BarChart3,
    Settings,
} from 'lucide-react';

const navigation = [
    { name: 'Dashboard', to: '/', icon: LayoutDashboard },
    { name: 'Items', to: '/items', icon: Package },
    { name: 'Vendors', to: '/vendors', icon: Users },
    { name: 'Inventory', to: '/inventory', icon: Warehouse },
    { name: 'Purchase Orders', to: '/purchase-orders', icon: FileText },
    { name: 'Reports', to: '/reports', icon: BarChart3 },
    { name: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar() {
    return (
        <aside className="fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 overflow-y-auto">
            <nav className="p-4 space-y-1">
                {navigation.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                            `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive
                                ? 'bg-primary-50 text-primary-700 font-medium'
                                : 'text-gray-700 hover:bg-gray-100'
                            }`
                        }
                    >
                        <item.icon className="w-5 h-5" />
                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}
