import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function PurchaseOrderListPage() {
    const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const statuses = [
        'ISSUED_TO_VENDOR',
        'PARTIALLY_RECEIVED',
        'COMPLETE',
        'CLOSED',
    ];

    useEffect(() => {
        fetchPurchaseOrders();
    }, [status, page]);

    const fetchPurchaseOrders = async () => {
        try {
            setLoading(true);
            const response = await api.get('/purchase-orders', {
                params: { status, page, limit: 20 },
            });
            setPurchaseOrders(response.data.data);
            setTotalPages(response.data.pagination.totalPages);
        } catch (error: any) {
            toast.error('Failed to fetch purchase orders');
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const badges: Record<string, string> = {
            ISSUED_TO_VENDOR: 'badge-info',
            PARTIALLY_RECEIVED: 'badge-warning',
            COMPLETE: 'badge-success',
            CLOSED: 'badge-gray',
        };

        return <span className={`badge ${badges[status]}`}>{status.replace(/_/g, ' ')}</span>;
    };

    const downloadPDF = async (poId: string, poNumber: string) => {
        try {
            const response = await api.get(`/purchase-orders/${poId}/pdf`, {
                responseType: 'blob',
            });

            // Create a blob URL and trigger download
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `PO-${poNumber}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success('PDF downloaded successfully');
        } catch (error: any) {
            toast.error('Failed to download PDF');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Purchase Orders</h1>
                    <p className="text-gray-600 mt-1">Manage purchase orders and track deliveries</p>
                </div>
                <Link to="/purchase-orders/new" className="btn btn-primary">
                    <Plus className="w-5 h-5 mr-2" />
                    Create PO
                </Link>
            </div>

            <div className="card">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Status</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="input"
                        >
                            <option value="">All Statuses</option>
                            {statuses.map((s) => (
                                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-end">
                        <button
                            onClick={() => {
                                setStatus('');
                                setPage(1);
                            }}
                            className="btn btn-outline w-full"
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>
            </div>

            <div className="card p-0">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="spinner"></div>
                    </div>
                ) : purchaseOrders.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">No purchase orders found</p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>PO Number</th>
                                        <th>Vendor</th>
                                        <th>Status</th>
                                        <th>Total Amount</th>
                                        <th>Expected Delivery</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {purchaseOrders.map((po) => (
                                        <tr key={po.id}>
                                            <td className="font-medium">{po.poNumber}</td>
                                            <td>{po.vendor.name}</td>
                                            <td>{getStatusBadge(po.status)}</td>
                                            <td>₹{po.grandTotal.toLocaleString()}</td>
                                            <td>
                                                {po.expectedDeliveryDate
                                                    ? new Date(po.expectedDeliveryDate).toLocaleDateString()
                                                    : '-'}
                                            </td>
                                            <td>{new Date(po.createdAt).toLocaleDateString()}</td>
                                            <td>
                                                <div className="flex items-center space-x-2">
                                                    <Link
                                                        to={`/purchase-orders/${po.id}/edit`}
                                                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                                                    >
                                                        View
                                                    </Link>
                                                    <button
                                                        onClick={() => downloadPDF(po.id, po.poNumber)}
                                                        className="text-green-600 hover:text-green-700 text-sm font-medium"
                                                    >
                                                        Download PDF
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
