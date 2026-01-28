import { useState, useEffect } from 'react';
import { useCompany } from '../contexts/CompanyContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
    const { selectedCompany } = useCompany();
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState({
        poPrefix: '',
        poNumberFormat: '',
        lowStockAlert: true,
        autoReorder: false,
    });

    useEffect(() => {
        if (selectedCompany) {
            fetchSettings();
        }
    }, [selectedCompany]);

    const fetchSettings = async () => {
        try {
            const response = await api.get(`/settings/company/${selectedCompany?.id}`);
            const data = response.data.data;
            setSettings({
                poPrefix: data.poPrefix,
                poNumberFormat: data.poNumberFormat,
                lowStockAlert: data.lowStockAlert,
                autoReorder: data.autoReorder,
            });
        } catch (error) {
            console.error('Failed to fetch settings:', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            await api.put(`/settings/company/${selectedCompany?.id}`, settings);
            toast.success('Settings updated successfully');
        } catch (error: any) {
            toast.error('Failed to update settings');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
                <p className="text-gray-600 mt-1">Manage company settings and preferences</p>
            </div>

            <form onSubmit={handleSubmit} className="card max-w-2xl">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Company Settings</h2>

                <div className="space-y-6">
                    <div>
                        <label className="label">PO Prefix</label>
                        <input
                            type="text"
                            value={settings.poPrefix}
                            onChange={(e) => setSettings({ ...settings, poPrefix: e.target.value })}
                            className="input"
                            placeholder="e.g., RAL"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Prefix for purchase order numbers
                        </p>
                    </div>

                    <div>
                        <label className="label">PO Number Format</label>
                        <input
                            type="text"
                            value={settings.poNumberFormat}
                            onChange={(e) => setSettings({ ...settings, poNumberFormat: e.target.value })}
                            className="input"
                            placeholder="e.g., 2025-###"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Use ### for auto-incrementing numbers
                        </p>
                    </div>

                    <div className="space-y-4">
                        <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.lowStockAlert}
                                onChange={(e) => setSettings({ ...settings, lowStockAlert: e.target.checked })}
                                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <div>
                                <span className="text-sm font-medium text-gray-700">Low Stock Alerts</span>
                                <p className="text-xs text-gray-500">
                                    Receive notifications when items fall below minimum stock level
                                </p>
                            </div>
                        </label>

                        <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.autoReorder}
                                onChange={(e) => setSettings({ ...settings, autoReorder: e.target.checked })}
                                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <div>
                                <span className="text-sm font-medium text-gray-700">Auto Reorder Suggestions</span>
                                <p className="text-xs text-gray-500">
                                    Automatically suggest reorder quantities based on usage patterns
                                </p>
                            </div>
                        </label>
                    </div>

                    <div className="pt-6 border-t border-gray-200">
                        <button type="submit" disabled={loading} className="btn btn-primary">
                            {loading ? 'Saving...' : 'Save Settings'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
