import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function PurchaseOrderFormPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [vendors, setVendors] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        vendorId: '',
        expectedDeliveryDate: '',
        notes: '',
        items: [] as any[],
    });

    useEffect(() => {
        fetchVendors();
        fetchItems();
        if (id) {
            fetchPurchaseOrder();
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

    const fetchItems = async () => {
        try {
            const response = await api.get('/items', { params: { limit: 100 } });
            setItems(response.data.data);
        } catch (error) {
            console.error('Failed to fetch items:', error);
        }
    };

    const fetchPurchaseOrder = async () => {
        try {
            const response = await api.get(`/purchase-orders/${id}`);
            const po = response.data.data;
            setFormData({
                vendorId: po.vendorId,
                expectedDeliveryDate: po.expectedDeliveryDate
                    ? new Date(po.expectedDeliveryDate).toISOString().split('T')[0]
                    : '',
                notes: po.notes || '',
                items: po.items.map((item: any) => ({
                    itemId: item.itemId,
                    quantity: item.quantity.toString(),
                    rate: item.rate.toString(),
                    gstPercent: item.gstPercent.toString(),
                })),
            });
        } catch (error: any) {
            toast.error('Failed to fetch purchase order');
            navigate('/purchase-orders');
        }
    };

    const addItem = () => {
        setFormData({
            ...formData,
            items: [...formData.items, { itemId: '', quantity: '', rate: '', gstPercent: '18' }],
        });
    };

    const removeItem = (index: number) => {
        setFormData({
            ...formData,
            items: formData.items.filter((_, i) => i !== index),
        });
    };

    const updateItem = (index: number, field: string, value: string) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setFormData({ ...formData, items: newItems });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.items.length === 0) {
            toast.error('Please add at least one item');
            return;
        }

        setLoading(true);

        try {
            if (id) {
                await api.put(`/purchase-orders/${id}`, formData);
                toast.success('Purchase order updated successfully');
            } else {
                await api.post('/purchase-orders', formData);
                toast.success('Purchase order issued to vendor successfully!');
            }
            navigate('/purchase-orders');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save purchase order');
        } finally {
            setLoading(false);
        }
    };

    const calculateTotal = () => {
        return formData.items.reduce((sum, item) => {
            const qty = parseFloat(item.quantity) || 0;
            const rate = parseFloat(item.rate) || 0;
            const gst = parseFloat(item.gstPercent) || 0;
            const itemTotal = qty * rate;
            const itemGst = itemTotal * (gst / 100);
            return sum + itemTotal + itemGst;
        }, 0);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <button onClick={() => navigate('/purchase-orders')} className="btn btn-outline">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        {id ? 'Edit Purchase Order' : 'Create Purchase Order'}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {id ? 'Update purchase order details' : 'Create a new purchase order'}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="card">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">PO Details</h2>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Vendor *</label>
                            <select
                                value={formData.vendorId}
                                onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                                className="input"
                                required
                            >
                                <option value="">Select Vendor</option>
                                {vendors.map((vendor) => (
                                    <option key={vendor.id} value={vendor.id}>
                                        {vendor.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="label">Expected Delivery Date</label>
                            <input
                                type="date"
                                value={formData.expectedDeliveryDate}
                                onChange={(e) => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                                className="input"
                            />
                        </div>
                    </div>

                    <div className="mt-4">
                        <label className="label">Notes</label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            className="input"
                            rows={2}
                        />
                    </div>
                </div>

                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">Items</h2>
                        <button type="button" onClick={addItem} className="btn btn-outline">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Item
                        </button>
                    </div>

                    <div className="space-y-4">
                        {formData.items.map((item, index) => (
                            <div key={index} className="grid grid-cols-12 gap-4 items-end p-4 bg-gray-50 rounded-lg">
                                <div className="col-span-4">
                                    <label className="label">Item</label>
                                    <select
                                        value={item.itemId}
                                        onChange={(e) => updateItem(index, 'itemId', e.target.value)}
                                        className="input"
                                        required
                                    >
                                        <option value="">Select Item</option>
                                        {items.map((i) => (
                                            <option key={i.id} value={i.id}>
                                                {i.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-span-2">
                                    <label className="label">Quantity</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={item.quantity}
                                        onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                        className="input"
                                        required
                                    />
                                </div>

                                <div className="col-span-2">
                                    <label className="label">Rate</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={item.rate}
                                        onChange={(e) => updateItem(index, 'rate', e.target.value)}
                                        className="input"
                                        required
                                    />
                                </div>

                                <div className="col-span-2">
                                    <label className="label">GST %</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={item.gstPercent}
                                        onChange={(e) => updateItem(index, 'gstPercent', e.target.value)}
                                        className="input"
                                        required
                                    />
                                </div>

                                <div className="col-span-2">
                                    <button
                                        type="button"
                                        onClick={() => removeItem(index)}
                                        className="btn btn-danger w-full"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {formData.items.length === 0 && (
                            <p className="text-gray-500 text-center py-8">No items added yet</p>
                        )}
                    </div>

                    {formData.items.length > 0 && (
                        <div className="mt-6 pt-6 border-t border-gray-200">
                            <div className="flex justify-end">
                                <div className="text-right">
                                    <p className="text-sm text-gray-600">Grand Total</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        ₹{calculateTotal().toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex items-center space-x-4">
                    <button type="submit" disabled={loading} className="btn btn-primary">
                        {loading ? 'Saving...' : id ? 'Update PO' : 'Create PO'}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/purchase-orders')}
                        className="btn btn-outline"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
