import { useEffect, useState } from 'react';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  UserCheck,
  UtensilsCrossed,
  Armchair,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function AdminDashboardPage() {
  const socket = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchStats();
    socket.on('order:created', refresh);
    socket.on('order:statusUpdated', refresh);
    socket.on('payment:completed', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:statusUpdated', refresh);
      socket.off('payment:completed', refresh);
    };
  }, [socket]);

  if (loading) return <LoadingSpinner text="Loading live restaurant analytics..." />;
  if (!data) return null;

  const { summary, charts, popularItems, lowStockIngredients, recentOrders, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Executive Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live metrics fetched directly from MongoDB across orders, billing, tables & inventory.
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
        >
          Refresh Metrics
        </button>
      </div>

      {lowStockIngredients.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Low Stock Alert ({lowStockIngredients.length} ingredient(s))</p>
            <p className="text-xs text-amber-800 mt-0.5">
              {lowStockIngredients
                .map((i) => `${i.name} (${i.currentStock} ${i.unit} left, min ${i.minStockLevel})`)
                .join(' • ')}
            </p>
          </div>
        </div>
      )}

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          subtitle="Verified paid invoices"
          icon={IndianRupee}
          accent="orange"
        />
        <StatCard
          title="Total Orders"
          value={summary.totalOrders}
          subtitle={`${summary.pendingOrders} active • ${summary.completedOrders} completed`}
          icon={ShoppingBag}
          accent="navy"
        />
        <StatCard
          title="Total Customers"
          value={summary.totalCustomers}
          subtitle="Registered guest profiles"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Total Employees"
          value={summary.totalEmployees}
          subtitle="Active restaurant staff"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Total Food Items"
          value={summary.totalFoodItems}
          subtitle="Across all menu categories"
          icon={UtensilsCrossed}
          accent="orange"
        />
        <StatCard
          title="Available Tables"
          value={`${summary.availableTables} / ${summary.totalTables}`}
          subtitle="Ready for walk-in or booking"
          icon={Armchair}
          accent="emerald"
        />
        <StatCard
          title="Pending / Active Orders"
          value={summary.pendingOrders}
          subtitle="Currently in kitchen or floor"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Orders"
          value={summary.completedOrders}
          subtitle="Fulfilled & settled"
          icon={CheckCircle2}
          accent="blue"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Daily Sales (Last 7 Days)</h3>
              <p className="text-xs text-slate-500">Revenue trend in INR</p>
            </div>
            <TrendingUp className="h-4 w-4 text-orange-500" />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailySales}>
                <defs>
                  <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#dailyGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Weekly Sales</h3>
            <p className="text-xs text-slate-500">Order volume & sales by ISO week</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="sales" fill="#0f172a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Monthly Revenue</h3>
            <p className="text-xs text-slate-500">Paid invoice totals by month</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Line type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Popular Food Items, Recent Orders, Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Popular Food Items</h3>
          <div className="space-y-3">
            {popularItems.length === 0 ? (
              <p className="text-sm text-slate-500">No item sales recorded yet.</p>
            ) : (
              popularItems.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      #{idx + 1} {item.name}
                    </p>
                    <p className="text-xs text-slate-500">{item.quantitySold} portions sold</p>
                  </div>
                  <span className="text-sm font-bold text-orange-600">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h3 className="text-base font-bold text-slate-900 mb-4">Recent Orders</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <th className="pb-2.5">Order #</th>
                  <th className="pb-2.5">Guest</th>
                  <th className="pb-2.5">Type</th>
                  <th className="pb-2.5">Total</th>
                  <th className="pb-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/80">
                    <td className="py-3 font-semibold text-slate-900">{o.orderNumber}</td>
                    <td className="py-3 text-slate-600">{o.customerName}</td>
                    <td className="py-3 text-slate-600">
                      {o.orderType} {o.table ? `(${o.table.tableNumber})` : ''}
                    </td>
                    <td className="py-3 font-semibold text-slate-900">{formatCurrency(o.totalAmount)}</td>
                    <td className="py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-4">Recent System Activities</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recentActivities.map((act) => (
            <div key={act.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-bold uppercase text-orange-600">{act.type}</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 truncate">{act.title}</p>
              <p className="mt-0.5 text-xs text-slate-500 truncate">{act.detail}</p>
              <p className="mt-2 text-[11px] text-slate-400">{formatDateTime(act.timestamp)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

