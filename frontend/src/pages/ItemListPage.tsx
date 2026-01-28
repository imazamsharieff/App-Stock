import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Filter } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ItemListPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [category, setCategory] = useState(searchParams.get('category') || '');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const categories = ['Carton', 'Label', 'Sticker', 'Film', 'Brochure', 'Manual', 'Other'];

    useEffect(() => {
        fetchItems();
    }, [search, category, page]);

    const fetchItems = async () => {
        try {
            setLoading(true);
            const response = await api.get('/items', {
                params: { search, category, page, limit: 20 },
            });
            setItems(response.data.data);
            setTotalPages(response.data.pagination.totalPages);
        } catch (error: any) {
            toast.error('Failed to fetch items');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this item?')) return;

        try {
            await api.delete(`/items/${id}`);
            toast.success('Item deleted successfully');
            fetchItems();
        } catch (error: any) {
            toast.error('Failed to delete item');
        }
    };

    const getStockBadge = (status: string) => {
        switch (status) {
            case 'OK':
                return <span className="badge badge-success">In Stock</span>;
            case 'LOW_STOCK':
                return <span className="badge badge-warning">Low Stock</span>;
            case 'OUT_OF_STOCK':
                return <span className="badge badge-danger">Out of Stock</span>;
            default:
                return <span className="badge badge-gray">Unknown</span>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Items</h1>
                    <p className="text-gray-600 mt-1">Manage your packaging items</p>
                </div>
                <Link to="/items/new" className="btn btn-primary">
                    <Plus className="w-5 h-5 mr-2" />
                    Add Item
                </Link>
            </div>

            {/* Filters */}
            <div className="card">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="label">Search</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by code or name..."
                                className="input pl-10"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="label">Category</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="input"
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-end">
                        <button
                            onClick={() => {
                                setSearch('');
                                setCategory('');
                                setPage(1);
                            }}
                            className="btn btn-outline w-full"
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* Items Table */}
            <div className="card p-0">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="spinner"></div>
                    </div>
                ) : items.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">No items found</p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Item Code</th>
                                        <th>Name</th>
                                        <th>Category</th>
                                        <th>Current Stock</th>
                                        <th>Min Stock</th>
                                        <th>UOM</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <tr key={item.id}>
                                            <td className="font-medium">{item.itemCode}</td>
                                            <td>{item.name}</td>
                                            <td>{item.category}</td>
                                            <td>{item.currentStock}</td>
                                            <td>{item.minStockLevel}</td>
                                            <td>{item.unitOfMeasure}</td>
                                            <td>{getStockBadge(item.stockStatus)}</td>
                                            <td>
                                                <div className="flex items-center space-x-2">
                                                    <Link
                                                        to={`/items/${item.id}/edit`}
                                                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDelete(item.id)}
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

                        {/* Pagination */}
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
