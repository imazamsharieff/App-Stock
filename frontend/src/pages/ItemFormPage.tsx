import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ItemFormPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [vendors, setVendors] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        name: '',
        category: 'Carton',
        unitOfMeasure: 'Nos',
        minStockLevel: '',
        notes: '',
        vendorIds: [] as string[],
    });

    const categories = ['Carton', 'Label', 'Sticker', 'Film', 'Brochure', 'Manual', 'Other'];
    const units = ['Nos', 'Kg', 'Roll', 'Box'];

    useEffect(() => {
        fetchVendors();
        if (id) {
            fetchItem();
        }
    }, [id]);

    const fetchVendors = async () => {
        try {
            const response = await api.get('/vendors', { params: { limit: 100 } });
            setVendors(response.data.data);
        } catch (error) {
            console.error('Failed to fetch vendors:', error);
        }
    };

    const fetchItem = async () => {
        try {
            const response = await api.get(`/items/${id}`);
            const item = response.data.data;
            setFormData({
                name: item.name,
                category: item.category,
                unitOfMeasure: item.unitOfMeasure,
                minStockLevel: item.minStockLevel.toString(),
                notes: item.notes || '',
                vendorIds: item.vendors.map((v: any) => v.vendorId),
            });
        } catch (error: any) {
            toast.error('Failed to fetch item');
            navigate('/items');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (id) {
                await api.put(`/items/${id}`, formData);
                toast.success('Item updated successfully');
            } else {
                await api.post('/items', formData);
                toast.success('Item created successfully');
            }
            navigate('/items');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save item');
        } finally {
            setLoading(false);
        }
    };

    const handleVendorToggle = (vendorId: string) => {
        setFormData((prev) => ({
            ...prev,
            vendorIds: prev.vendorIds.includes(vendorId)
                ? prev.vendorIds.filter((id) => id !== vendorId)
                : [...prev.vendorIds, vendorId],
        }));
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <button onClick={() => navigate('/items')} className="btn btn-outline">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        {id ? 'Edit Item' : 'Add New Item'}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {id ? 'Update item details' : 'Create a new packaging item'}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="card max-w-2xl">
                <div className="space-y-6">
                    <div>
                        <label className="label">Item Name *</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="input"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Category *</label>
                            <select
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                className="input"
                                required
                            >
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="label">Unit of Measure *</label>
                            <select
                                value={formData.unitOfMeasure}
                                onChange={(e) => setFormData({ ...formData, unitOfMeasure: e.target.value })}
                                className="input"
                                required
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit}>{unit}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="label">Minimum Stock Level *</label>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.minStockLevel}
                            onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })}
                            className="input"
                            required
                        />
                    </div>

                    <div>
                        <label className="label">Vendor Mapping</label>
                        <div className="border border-gray-300 rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                            {vendors.length === 0 ? (
                                <p className="text-sm text-gray-500">No vendors available</p>
                            ) : (
                                vendors.map((vendor) => (
                                    <label key={vendor.id} className="flex items-center space-x-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.vendorIds.includes(vendor.id)}
                                            onChange={() => handleVendorToggle(vendor.id)}
                                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                        />
                                        <span className="text-sm text-gray-700">{vendor.name}</span>
                                    </label>
                                ))
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="label">Notes</label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            className="input"
                            rows={3}
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <button type="submit" disabled={loading} className="btn btn-primary">
                            {loading ? 'Saving...' : id ? 'Update Item' : 'Create Item'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/items')}
                            className="btn btn-outline"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
