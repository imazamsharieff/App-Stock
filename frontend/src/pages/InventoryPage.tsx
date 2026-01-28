import { useState, useEffect } from 'react';
import { Plus, Minus, Settings as SettingsIcon } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function InventoryPage() {
    const [activeTab, setActiveTab] = useState<'stock-in' | 'stock-out' | 'adjustments'>('stock-in');
    const [items, setItems] = useState<any[]>([]);
    const [movements, setMovements] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        itemId: '',
        quantity: '',
        unitCost: '',
        referenceNumber: '',
        qcStatus: 'Pass',
        destination: '',
        reason: '',
    });

    useEffect(() => {
        fetchItems();
        fetchMovements();
    }, []);

    const fetchItems = async () => {
        try {
            const response = await api.get('/items', { params: { limit: 100 } });
            setItems(response.data.data);
        } catch (error) {
            console.error('Failed to fetch items:', error);
        }
    };

    const fetchMovements = async () => {
        try {
            const response = await api.get('/inventory/movements', { params: { limit: 50 } });
            setMovements(response.data.data);
        } catch (error) {
            console.error('Failed to fetch movements:', error);
        }
    };

    const handleStockIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            await api.post('/inventory/stock-in', formData);
            toast.success('Stock in recorded successfully');
            resetForm();
            fetchMovements();
            fetchItems();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to record stock in');
        } finally {
            setLoading(false);
        }
    };

    const handleStockOut = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            await api.post('/inventory/stock-out', formData);
            toast.success('Stock out recorded successfully');
            resetForm();
            fetchMovements();
            fetchItems();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to record stock out');
        } finally {
            setLoading(false);
        }
    };

    const handleAdjustment = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            await api.post('/inventory/adjustment', formData);
            toast.success('Adjustment created successfully. Awaiting approval.');
            resetForm();
            fetchMovements();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to create adjustment');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            itemId: '',
            quantity: '',
            unitCost: '',
            referenceNumber: '',
            qcStatus: 'Pass',
            destination: '',
            reason: '',
        });
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
                <p className="text-gray-600 mt-1">Manage stock movements and adjustments</p>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                    {[
                        { id: 'stock-in', label: 'Stock In', icon: Plus },
                        { id: 'stock-out', label: 'Stock Out', icon: Minus },
                        { id: 'adjustments', label: 'Adjustments', icon: SettingsIcon },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                                    ? 'border-primary-500 text-primary-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            <tab.icon className="w-5 h-5" />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </nav>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form */}
                <div className="lg:col-span-1">
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">
                            {activeTab === 'stock-in' ? 'Record Stock In' :
                                activeTab === 'stock-out' ? 'Record Stock Out' :
                                    'Create Adjustment'}
                        </h2>

                        <form
                            onSubmit={
                                activeTab === 'stock-in' ? handleStockIn :
                                    activeTab === 'stock-out' ? handleStockOut :
                                        handleAdjustment
                            }
                            className="space-y-4"
                        >
                            <div>
                                <label className="label">Item *</label>
                                <select
                                    value={formData.itemId}
                                    onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                                    className="input"
                                    required
                                >
                                    <option value="">Select Item</option>
                                    {items.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.name} ({item.currentStock} {item.unitOfMeasure})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="label">Quantity *</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.quantity}
                                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                    className="input"
                                    required
                                />
                            </div>

                            {activeTab === 'stock-in' && (
                                <>
                                    <div>
                                        <label className="label">Unit Cost *</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={formData.unitCost}
                                            onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                                            className="input"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="label">GRN/Invoice Number</label>
                                        <input
                                            type="text"
                                            value={formData.referenceNumber}
                                            onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                                            className="input"
                                        />
                                    </div>

                                    <div>
                                        <label className="label">QC Status</label>
                                        <select
                                            value={formData.qcStatus}
                                            onChange={(e) => setFormData({ ...formData, qcStatus: e.target.value })}
                                            className="input"
                                        >
                                            <option value="Pass">Pass</option>
                                            <option value="Fail">Fail</option>
                                            <option value="Partial">Partial</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            {activeTab === 'stock-out' && (
                                <>
                                    <div>
                                        <label className="label">Destination *</label>
                                        <input
                                            type="text"
                                            value={formData.destination}
                                            onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                                            className="input"
                                            placeholder="e.g., Factory A, Production Line"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="label">Reason</label>
                                        <input
                                            type="text"
                                            value={formData.reason}
                                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                            className="input"
                                        />
                                    </div>
                                </>
                            )}

                            {activeTab === 'adjustments' && (
                                <div>
                                    <label className="label">Reason *</label>
                                    <textarea
                                        value={formData.reason}
                                        onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                        className="input"
                                        rows={3}
                                        required
                                    />
                                </div>
                            )}

                            <button type="submit" disabled={loading} className="btn btn-primary w-full">
                                {loading ? 'Processing...' : 'Submit'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Movement History */}
                <div className="lg:col-span-2">
                    <div className="card p-0">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <h2 className="text-lg font-semibold text-gray-900">Recent Movements</h2>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Item</th>
                                        <th>Type</th>
                                        <th>Quantity</th>
                                        <th>Reference</th>
                                        <th>User</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {movements.map((movement) => (
                                        <tr key={movement.id}>
                                            <td>{new Date(movement.createdAt).toLocaleDateString()}</td>
                                            <td>{movement.item.name}</td>
                                            <td>
                                                <span className={`badge ${movement.movementType === 'STOCK_IN' ? 'badge-success' :
                                                        movement.movementType === 'STOCK_OUT' ? 'badge-warning' :
                                                            'badge-info'
                                                    }`}>
                                                    {movement.movementType.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td className={movement.quantity < 0 ? 'text-red-600' : 'text-green-600'}>
                                                {movement.quantity > 0 ? '+' : ''}{movement.quantity} {movement.item.unitOfMeasure}
                                            </td>
                                            <td>{movement.referenceNumber || movement.destination || '-'}</td>
                                            <td>{movement.user.firstName} {movement.user.lastName}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
