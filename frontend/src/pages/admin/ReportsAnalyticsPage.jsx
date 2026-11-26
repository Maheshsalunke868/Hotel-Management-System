import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils/format';

const COLORS = ['#f97316', '#0f172a', '#10b981', '#3b82f6', '#f59e0b'];

export default function ReportsAnalyticsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState('sales');

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/reports', {
        params: { startDate: startDate || undefined, endDate: endDate || undefined },
      });
      setReport(res.data.data);
    } catch {
      toast.error('Failed to generate reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const exportPdf = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('SaffronPlate RMS — Business & Sales Report', 14, 18);
    doc.setFontSize(10);
    doc.text(
      `Total Revenue: INR ${report.totals.totalRevenue.toFixed(2)} | Tax: INR ${report.totals.totalTax.toFixed(2)} | Transactions: ${report.totals.totalPaidTransactions}`,
      14,
      26
    );

    autoTable(doc, {
      startY: 34,
      head: [['Date', 'Transactions', 'Revenue (INR)', 'GST (INR)']],
      body: report.salesByDay.map((d) => [
        d._id,
        d.count,
        d.revenue.toFixed(2),
        d.tax.toFixed(2),
      ]),
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 10,
      head: [['Popular Food Item', 'Qty Sold', 'Revenue (INR)']],
      body: report.foodPopularity.slice(0, 10).map((f) => [
        f.name,
        f.quantitySold,
        f.revenue.toFixed(2),
      ]),
    });

    doc.save(`SaffronPlate-Report-${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF report exported');
  };

  const exportExcel = () => {
    if (!report) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.salesByDay), 'Daily Sales');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.foodPopularity), 'Food Popularity');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.paymentsByMethod), 'Payment Methods');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        report.inventoryReport.map((i) => ({
          Name: i.name,
          Stock: i.currentStock,
          Unit: i.unit,
          MinLevel: i.minStockLevel,
          CostPerUnit: i.costPerUnit,
        }))
      ),
      'Inventory'
    );
    XLSX.writeFile(wb, `SaffronPlate-Report-${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Excel workbook exported');
  };

  if (loading) return <LoadingSpinner text="Aggregating reports from MongoDB..." />;
  if (!report) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">
            Daily, weekly, monthly, and yearly analytics with PDF, Excel, and print exports.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
          <button
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" /> Export Excel
          </button>
          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600"
          >
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="no-print flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={fetchReports}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          <Filter className="h-3.5 w-3.5" /> Apply Filter
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Revenue</p>
          <p className="mt-1 text-xl font-extrabold text-orange-600">
            {formatCurrency(report.totals.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">GST Collected</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {formatCurrency(report.totals.totalTax)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Discounts</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-600">
            {formatCurrency(report.totals.totalDiscount)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Paid Invoices</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {report.totals.totalPaidTransactions}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'sales', label: 'Sales (Daily/Weekly/Monthly/Yearly)' },
          { id: 'foods', label: 'Food Popularity' },
          { id: 'payments', label: 'Payments' },
          { id: 'inventory', label: 'Inventory' },
          { id: 'customers', label: 'Customers & Staff' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              activeTab === t.id ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'sales' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900 mb-3">Daily Revenue Chart</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.salesByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Bar dataKey="revenue" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="font-bold text-slate-900">Period Breakdown</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-700 mb-1.5">Weekly</p>
                {report.salesByWeek.map((w) => (
                  <div key={w._id} className="flex justify-between py-1">
                    <span>{w._id}</span>
                    <span className="font-bold">{formatCurrency(w.revenue)}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-700 mb-1.5">Monthly</p>
                {report.salesByMonth.map((m) => (
                  <div key={m._id} className="flex justify-between py-1">
                    <span>{m._id}</span>
                    <span className="font-bold">{formatCurrency(m.revenue)}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-700 mb-1.5">Yearly</p>
                {report.salesByYear.map((y) => (
                  <div key={y._id} className="flex justify-between py-1">
                    <span>{y._id}</span>
                    <span className="font-bold">{formatCurrency(y.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'foods' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-bold text-slate-900 mb-4">Top Selling Dishes</h3>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Dish</th>
                <th className="py-2">Portions Sold</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.foodPopularity.map((f) => (
                <tr key={f._id}>
                  <td className="py-2.5 font-semibold">{f.name}</td>
                  <td className="py-2.5">{f.quantitySold}</td>
                  <td className="py-2.5 text-right font-bold text-orange-600">
                    {formatCurrency(f.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900 mb-3">Payment Method Share</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.paymentsByMethod}
                    dataKey="total"
                    nameKey="_id"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label={(entry) => `${entry._id}: ${formatCurrency(entry.total)}`}
                  >
                    {report.paymentsByMethod.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900 mb-3">Orders by Type & Status</h3>
            <div className="space-y-3 text-sm">
              {report.ordersByType.map((t) => (
                <div key={t._id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span className="font-semibold">{t._id}</span>
                  <span>
                    {t.count} orders • <b>{formatCurrency(t.amount)}</b>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 overflow-x-auto">
          <h3 className="font-bold text-slate-900 mb-3">Current Stock Valuation</h3>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Ingredient</th>
                <th className="py-2">Stock</th>
                <th className="py-2">Min Level</th>
                <th className="py-2 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.inventoryReport.map((i) => (
                <tr key={i._id}>
                  <td className="py-2 font-semibold">{i.name}</td>
                  <td className="py-2">
                    {i.currentStock} {i.unit}
                  </td>
                  <td className="py-2">
                    {i.minStockLevel} {i.unit}
                  </td>
                  <td className="py-2 text-right font-bold">
                    {formatCurrency(i.currentStock * i.costPerUnit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900 mb-3">Top Customers</h3>
            <div className="space-y-2 text-sm">
              {report.customerReport.map((c) => (
                <div key={c._id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span className="font-semibold">{c.customerName}</span>
                  <span>
                    {c.ordersCount} orders • <b>{formatCurrency(c.totalSpent)}</b>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900 mb-3">Employee Attendance Summary</h3>
            <div className="space-y-2 text-sm">
              {report.employeeReport.map((e) => (
                <div key={e._id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <div>
                    <span className="font-semibold">{e.name}</span>
                    <span className="ml-2 text-xs text-slate-500">({e.role})</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-700">
                    Present: {e.attendance.present} / {e.attendance.totalRecords}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

