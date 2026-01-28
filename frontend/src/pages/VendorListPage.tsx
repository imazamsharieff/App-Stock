import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function VendorListPage() {
    const [vendors, setVendors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        fetchVendors();
    }, [search, page]);

    const fetchVendors = async () => {
        try {
            setLoading(true);
            const response = await api.get('/vendors', {
                params: { search, page, limit: 20 },
            });
            setVendors(response.data.data);
            setTotalPages(response.data.pagination.totalPages);
        } catch (error: any) {
            toast.error('Failed to fetch vendors');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this vendor?')) return;

        try {
            await api.delete(`/vendors/${id}`);
            toast.success('Vendor deleted successfully');
            fetchVendors();
        } catch (error: any) {
            toast.error('Failed to delete vendor');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Vendors</h1>
                    <p className="text-gray-600 mt-1">Manage your vendor relationships</p>
                </div>
                <Link to="/vendors/new" className="btn btn-primary">
                    <Plus className="w-5 h-5 mr-2" />
                    Add Vendor
                </Link>
            </div>

            <div className="card">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search vendors..."
                        className="input pl-10"
                    />
                </div>
            </div>

            <div className="card p-0">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="spinner"></div>
                    </div>
                ) : vendors.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">No vendors found</p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Contact Person</th>
                                        <th>Phone</th>
                                        <th>Email</th>
                                        <th>Lead Time</th>
                                        <th>Rating</th>
                                        <th>Total POs</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {vendors.map((vendor) => (
                                        <tr key={vendor.id}>
                                            <td className="font-medium">{vendor.name}</td>
                                            <td>{vendor.contactName || '-'}</td>
                                            <td>{vendor.contactNumber || '-'}</td>
                                            <td>{vendor.email || '-'}</td>
                                            <td>{vendor.leadTimeDays ? `${vendor.leadTimeDays} days` : '-'}</td>
                                            <td>
                                                {vendor.rating ? (
                                                    <div className="flex items-center">
                                                        <span className="text-yellow-500">★</span>
                                                        <span className="ml-1">{vendor.rating.toFixed(1)}</span>
                                                    </div>
                                                ) : '-'}
                                            </td>
                                            <td>{vendor._count?.purchaseOrders || 0}</td>
                                            <td>
                                                <div className="flex items-center space-x-2">
                                                    <Link
                                                        to={`/vendors/${vendor.id}/edit`}
                                                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDelete(vendor.id)}
                                                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
                                <button
                                    onClick={() => setPage(page - 1)}
                                    disabled={page === 1}
                                    className="btn btn-outline disabled:opacity-50"
                                >
                                    Previous
                                </button>
                                <span className="text-sm text-gray-600">
                                    Page {page} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage(page + 1)}
                                    disabled={page === totalPages}
                                    className="btn btn-outline disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
