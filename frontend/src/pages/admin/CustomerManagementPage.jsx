import { useEffect, useState } from 'react';
import { Search, Eye, UserCheck, UserX, Plus, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/format';

export default function CustomerManagementPage() {
  const { user } = useAuth();
  const canModify = ['Admin', 'Manager'].includes(user?.role);

  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [details, setDetails] = useState(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });
  const [saving, setSaving] = useState(false);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/customers', {
        params: { page, limit: 12, search: search || undefined },
      });
      setCustomers(res.data.data || []);
      setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [page, search]);

  const openFormModal = (cust = null) => {
    setEditingCustomer(cust);
    if (cust) {
      setForm({
        name: cust.name || '',
        email: cust.email || '',
        password: '',
        phone: cust.phone || '',
        address: cust.address || '',
      });
    } else {
      setForm({ name: '', email: '', password: '', phone: '', address: '' });
    }
    setFormModalOpen(true);
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCustomer) {
        await api.put(`/users/customers/${editingCustomer._id}`, {
          name: form.name,
          phone: form.phone,
          address: form.address,
        });
        toast.success('Customer updated');
      } else {
        await api.post('/users/customers', form);
        toast.success('Customer added to database');
      }
      setFormModalOpen(false);
      loadCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const viewDetails = async (id) => {
    try {
      const res = await api.get(`/users/customers/${id}`);
      setDetails(res.data.data);
    } catch {
      toast.error('Failed to load customer history');
    }
  };

  const toggleStatus = async (c) => {
    try {
      await api.patch(`/users/${c._id}/status`, { isActive: !c.isActive });
      toast.success(`Customer account ${!c.isActive ? 'activated' : 'deactivated'}`);
      loadCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Customer Management</h1>
          <p className="text-sm text-slate-500">
            Search customer accounts, add or edit profiles, inspect order history, and manage status.
          </p>
        </div>
        <button
          onClick={() => openFormModal()}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 transition"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search customers by name, email, or phone..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        {loading ? (
          <LoadingSpinner text="Loading customer directory..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-2">Customer</th>
                  <th className="py-3 px-2">Phone & Address</th>
                  <th className="py-3 px-2">Orders</th>
                  <th className="py-3 px-2">Total Spent</th>
                  <th className="py-3 px-2">Reservations</th>
                  <th className="py-3 px-2">Account</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                      {c.customerCode && (
                        <span className="text-[11px] font-mono text-orange-600">{c.customerCode}</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">{c.phone || '-'}</p>
                      <p className="text-slate-500">{c.address || '-'}</p>
                    </td>
                    <td className="py-3 px-2 font-semibold">{c.totalOrders}</td>
                    <td className="py-3 px-2 font-bold text-orange-600">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="py-3 px-2">{c.totalReservations}</td>
                    <td className="py-3 px-2">
                      <StatusBadge status={c.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-3 px-2 text-right space-x-1.5">
                      <button
                        onClick={() => viewDetails(c._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> History
                      </button>
                      {canModify && (
                        <>
                          <button
                            onClick={() => openFormModal(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => toggleStatus(c)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              c.isActive
                                ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                                : 'border border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {c.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            {c.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPageChange={setPage} />
      </div>

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingCustomer ? 'Edit Customer Details' : 'Add New Customer'}
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Email</label>
            <input
              type="email"
              required
              disabled={Boolean(editingCustomer)}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          {!editingCustomer && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600"
            >
              {saving ? 'Saving...' : editingCustomer ? 'Update Customer' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer History Modal */}
      <Modal
        isOpen={Boolean(details)}
        onClose={() => setDetails(null)}
        title={details?.customer?.name || 'Customer Profile'}
        subtitle={`${details?.customer?.email || ''} • ${details?.customer?.phone || ''}`}
        maxWidth="max-w-2xl"
      >
        {details && (
          <div className="space-y-5">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <span className="font-bold text-slate-800">Address:</span>{' '}
              {details.customer.address || 'Not provided'}
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">
                Order History ({details.orders.length})
              </h4>
              <div className="max-h-44 overflow-y-auto space-y-2">
                {details.orders.map((o) => (
                  <div key={o._id} className="flex justify-between rounded-xl border border-slate-100 p-2.5 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{o.orderNumber}</span>
                      <p className="text-slate-500">
                        {formatDate(o.createdAt)} • {o.orderType}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-orange-600">{formatCurrency(o.totalAmount)}</span>
                      <div className="mt-0.5">
                        <StatusBadge status={o.status} />
                      </div>
                    </div>
                  </div>
                ))}
                {details.orders.length === 0 && (
                  <p className="text-xs text-slate-500">No orders placed yet.</p>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">
                Reservation History ({details.reservations.length})
              </h4>
              <div className="max-h-44 overflow-y-auto space-y-2">
                {details.reservations.map((r) => (
                  <div key={r._id} className="flex justify-between rounded-xl border border-slate-100 p-2.5 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{r.reservationCode}</span>
                      <p className="text-slate-500">
                        {r.reservationDate} at {r.timeSlot} ({r.guestCount} guests)
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
                {details.reservations.length === 0 && (
                  <p className="text-xs text-slate-500">No table reservations yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
