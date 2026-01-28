import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function VendorFormPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        gstNumber: '',
        contactName: '',
        contactNumber: '',
        email: '',
        paymentTerms: '',
        leadTimeDays: '',
        rating: '',
        address: '',
        notes: '',
    });

    useEffect(() => {
        if (id) {
            fetchVendor();
        }
    }, [id]);

    const fetchVendor = async () => {
        try {
            const response = await api.get(`/vendors/${id}`);
            const vendor = response.data.data;
            setFormData({
                name: vendor.name,
                gstNumber: vendor.gstNumber || '',
                contactName: vendor.contactName || '',
                contactNumber: vendor.contactNumber || '',
                email: vendor.email || '',
                paymentTerms: vendor.paymentTerms || '',
                leadTimeDays: vendor.leadTimeDays?.toString() || '',
                rating: vendor.rating?.toString() || '',
                address: vendor.address || '',
                notes: vendor.notes || '',
            });
        } catch (error: any) {
            toast.error('Failed to fetch vendor');
            navigate('/vendors');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (id) {
                await api.put(`/vendors/${id}`, formData);
                toast.success('Vendor updated successfully');
            } else {
                await api.post('/vendors', formData);
                toast.success('Vendor created successfully');
            }
            navigate('/vendors');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save vendor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <button onClick={() => navigate('/vendors')} className="btn btn-outline">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        {id ? 'Edit Vendor' : 'Add New Vendor'}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {id ? 'Update vendor details' : 'Create a new vendor'}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="card max-w-2xl">
                <div className="space-y-6">
                    <div>
                        <label className="label">Vendor Name *</label>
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
                            <label className="label">GST Number</label>
                            <input
                                type="text"
                                value={formData.gstNumber}
                                onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="label">Contact Person</label>
                            <input
                                type="text"
                                value={formData.contactName}
                                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                                className="input"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Contact Number</label>
                            <input
                                type="tel"
                                value={formData.contactNumber}
                                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="label">Email</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="input"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="label">Payment Terms</label>
                            <input
                                type="text"
                                value={formData.paymentTerms}
                                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                                className="input"
                                placeholder="e.g., 30 days"
                            />
                        </div>

                        <div>
                            <label className="label">Lead Time (Days)</label>
                            <input
                                type="number"
                                value={formData.leadTimeDays}
                                onChange={(e) => setFormData({ ...formData, leadTimeDays: e.target.value })}
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="label">Rating (1-5)</label>
                            <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="5"
                                value={formData.rating}
                                onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                                className="input"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="label">Address</label>
                        <textarea
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            className="input"
                            rows={2}
                        />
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
                            {loading ? 'Saving...' : id ? 'Update Vendor' : 'Create Vendor'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/vendors')}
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
