import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, AlertTriangle, FileText, TrendingUp, Activity } from 'lucide-react';
import api from '../services/api';
import { useCompany } from '../contexts/CompanyContext';

export default function DashboardPage() {
    const { selectedCompany } = useCompany();
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (selectedCompany) {
            fetchDashboardStats();
        }
    }, [selectedCompany]);

    const fetchDashboardStats = async () => {
        try {
            setLoading(true);
            const response = await api.get('/dashboard/stats');
            setStats(response.data.data);
        } catch (error) {
            console.error('Failed to fetch dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-600 mt-1">Welcome to {selectedCompany?.name}</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="card">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Total Stock Value</p>
                            <p className="text-2xl font-bold text-gray-900 mt-2">
                                ₹{stats?.totalStockValue?.toLocaleString() || 0}
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                            <Package className="w-6 h-6 text-primary-600" />
                        </div>
                    </div>
                </div>

                <Link to="/items?filter=low-stock" className="card hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
                            <p className="text-2xl font-bold text-orange-600 mt-2">
                                {stats?.lowStockCount || 0}
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                            <AlertTriangle className="w-6 h-6 text-orange-600" />
                        </div>
                    </div>
                </Link>

                <Link to="/purchase-orders?status=pending" className="card hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Pending POs</p>
                            <p className="text-2xl font-bold text-blue-600 mt-2">
                                {stats?.pendingPOCount || 0}
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <FileText className="w-6 h-6 text-blue-600" />
                        </div>
                    </div>
                </Link>

                <div className="card">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Total Items</p>
                            <p className="text-2xl font-bold text-gray-900 mt-2">
                                {stats?.totalItems || 0}
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-green-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                        <Activity className="w-5 h-5 mr-2" />
                        Recent Activity
                    </h2>
                </div>

                {stats?.recentActivity && stats.recentActivity.length > 0 ? (
                    <div className="space-y-4">
                        {stats.recentActivity.map((activity: any, index: number) => (
                            <div key={index} className="flex items-start space-x-3 pb-4 border-b border-gray-200 last:border-0">
                                <div className={`w-2 h-2 rounded-full mt-2 ${activity.type === 'inventory' ? 'bg-blue-500' : 'bg-green-500'
                                    }`}></div>
                                <div className="flex-1">
                                    <p className="text-sm text-gray-900">{activity.description}</p>
                                    {activity.user && (
                                        <p className="text-xs text-gray-500 mt-1">by {activity.user}</p>
                                    )}
                                    {activity.status && (
                                        <span className={`badge mt-1 ${activity.status === 'COMPLETE' ? 'badge-success' :
                                                activity.status === 'DRAFT' ? 'badge-gray' :
                                                    'badge-info'
                                            }`}>
                                            {activity.status}
                                        </span>
                                    )}
                                    <p className="text-xs text-gray-400 mt-1">
                                        {new Date(activity.createdAt).toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-500 text-center py-8">No recent activity</p>
                )}
            </div>
        </div>
    );
}
