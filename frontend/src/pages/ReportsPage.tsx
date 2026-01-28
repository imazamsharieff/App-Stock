import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ReportsPage() {
    const [activeReport, setActiveReport] = useState<string>('stock-ledger');
    const [loading, setLoading] = useState(false);
    const [reportData, setReportData] = useState<any>(null);
    const [filters, setFilters] = useState({
        startDate: '',
        endDate: '',
        itemId: '',
    });

    const reports = [
        { id: 'stock-ledger', name: 'Stock Ledger', endpoint: '/reports/stock-ledger' },
        { id: 'consumption', name: 'Consumption Summary', endpoint: '/reports/consumption' },
        { id: 'vendor-performance', name: 'Vendor Performance', endpoint: '/reports/vendor-performance' },
        { id: 'pending-pos', name: 'Pending/Overdue POs', endpoint: '/reports/pending-pos' },
        { id: 'forecast', name: '90-Day Forecast', endpoint: '/reports/forecast' },
    ];

    const generateReport = async () => {
        setLoading(true);

        try {
            const report = reports.find(r => r.id === activeReport);
            const response = await api.get(report!.endpoint, { params: filters });
            setReportData(response.data.data);
            toast.success('Report generated successfully');
        } catch (error: any) {
            toast.error('Failed to generate report');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
                <p className="text-gray-600 mt-1">Generate and export various reports</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Report Selection */}
                <div className="lg:col-span-1">
                    <div className="card p-0">
                        <div className="px-4 py-3 border-b border-gray-200">
                            <h2 className="font-semibold text-gray-900">Report Types</h2>
                        </div>
                        <nav className="p-2">
                            {reports.map((report) => (
                                <button
                                    key={report.id}
                                    onClick={() => {
                                        setActiveReport(report.id);
                                        setReportData(null);
                                    }}
                                    className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${activeReport === report.id
                                            ? 'bg-primary-50 text-primary-700 font-medium'
                                            : 'text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    <div className="flex items-center space-x-2">
                                        <FileText className="w-4 h-4" />
                                        <span className="text-sm">{report.name}</span>
                                    </div>
                                </button>
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Report Content */}
                <div className="lg:col-span-3">
                    <div className="card">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-semibold text-gray-900">
                                {reports.find(r => r.id === activeReport)?.name}
                            </h2>
                            {reportData && (
                                <button className="btn btn-outline">
                                    <Download className="w-4 h-4 mr-2" />
                                    Export
                                </button>
                            )}
                        </div>

                        {/* Filters */}
                        <div className="grid grid-cols-3 gap-4 mb-6">
                            <div>
                                <label className="label">Start Date</label>
                                <input
                                    type="date"
                                    value={filters.startDate}
                                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                                    className="input"
                                />
                            </div>

                            <div>
                                <label className="label">End Date</label>
                                <input
                                    type="date"
                                    value={filters.endDate}
                                    onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                                    className="input"
                                />
                            </div>

                            <div className="flex items-end">
                                <button
                                    onClick={generateReport}
                                    disabled={loading}
                                    className="btn btn-primary w-full"
                                >
                                    {loading ? 'Generating...' : 'Generate Report'}
                                </button>
                            </div>
                        </div>

                        {/* Report Data */}
                        {reportData ? (
                            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                                    {JSON.stringify(reportData, null, 2)}
                                </pre>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                                <p>Click "Generate Report" to view data</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
