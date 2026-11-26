import { useEffect, useState } from 'react';
import { Plus, Truck, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/format';

export default function SupplierManagementPage() {
  const [tab, setTab] = useState('suppliers');
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [supModal, setSupModal] = useState(false);
  const [editingSup, setEditingSup] = useState(null);
  const [supForm, setSupForm] = useState({
    name: '',
    companyName: '',
    email: '',
    phone: '',
    address: '',
    gstNumber: '',
    productsSupplied: '',
  });

  const [purModal, setPurModal] = useState(false);
  const [purForm, setPurForm] = useState({
    supplierId: '',
    invoiceRef: '',
    notes: '',
    items: [{ ingredientId: '', quantity: 5, unitCost: 100 }],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes, iRes] = await Promise.all([
        api.get('/suppliers'),
        api.get('/suppliers/purchases'),
        api.get('/inventory/ingredients'),
      ]);
      setSuppliers(sRes.data.data || []);
      setPurchases(pRes.data.data || []);
      setIngredients(iRes.data.data || []);
    } catch {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openSupModal = (sup = null) => {
    setEditingSup(sup);
    if (sup) {
      setSupForm({
        name: sup.name,
        companyName: sup.companyName,
        email: sup.email || '',
        phone: sup.phone,
        address: sup.address || '',
        gstNumber: sup.gstNumber || '',
        productsSupplied: (sup.productsSupplied || []).join(', '),
      });
    } else {
      setSupForm({
        name: '',
        companyName: '',
        email: '',
        phone: '',
        address: '',
        gstNumber: '',
        productsSupplied: '',
      });
    }
    setSupModal(true);
  };

  const handleSaveSup = async (e) => {
    e.preventDefault();
    try {
      if (editingSup) {
        await api.put(`/suppliers/${editingSup._id}`, supForm);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', supForm);
        toast.success('Supplier added');
      }
      setSupModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save supplier');
    }
  };

  const handleDeleteSup = async (id) => {
    try {
      await api.delete(`/suppliers/${id}`);
      toast.success('Supplier deleted');
      loadData();
    } catch {
      toast.error('Delete failed');
    }
  };

  const openPurModal = () => {
    setPurForm({
      supplierId: suppliers[0]?._id || '',
      invoiceRef: '',
      notes: '',
      items: [
        {
          ingredientId: ingredients[0]?._id || '',
          quantity: 10,
          unitCost: ingredients[0]?.costPerUnit || 100,
        },
      ],
    });
    setPurModal(true);
  };

  const handleCreatePurchase = async (e) => {
    e.preventDefault();
    try {
      await api.post('/suppliers/purchases', { ...purForm, status: 'Received' });
      toast.success('Purchase recorded and inventory restocked!');
      setPurModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Purchase recording failed');
    }
  };

  if (loading) return <LoadingSpinner text="Loading suppliers & purchases..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Supplier & Purchase Management</h1>
          <p className="text-sm text-slate-500">
            Manage vendor contacts and record supply purchases that auto-restock inventory.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={openPurModal}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ShoppingCart className="h-4 w-4 text-orange-500" />
            Record Purchase
          </button>
          <button
            onClick={() => openSupModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Add Supplier
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('suppliers')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'suppliers' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Suppliers ({suppliers.length})
        </button>
        <button
          onClick={() => setTab('purchases')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'purchases' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Purchase History ({purchases.length})
        </button>
      </div>

      {tab === 'suppliers' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s) => (
            <div key={s._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{s.companyName}</h3>
                    <p className="text-xs text-slate-500">Contact: {s.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteSup(s._id)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p>Phone: {s.phone}</p>
                <p>Email: {s.email || '-'}</p>
                <p>GST: {s.gstNumber || '-'}</p>
                <p className="text-orange-600 font-semibold">
                  Products: {(s.productsSupplied || []).join(', ') || 'General'}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="font-semibold text-slate-700">
                  {s.totalPurchases} orders ({formatCurrency(s.totalSpent)})
                </span>
                <button
                  onClick={() => openSupModal(s)}
                  className="font-bold text-orange-600 hover:underline"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Purchase #</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-bold text-slate-900">{p.purchaseNumber}</td>
                  <td className="px-4 py-3">{p.supplier?.companyName || '-'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {p.items.map((i) => `${i.ingredientName} (${i.quantity} ${i.unit})`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-bold">{formatCurrency(p.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status === 'Received' ? 'Completed' : p.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.purchaseDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Supplier Modal */}
      <Modal
        isOpen={supModal}
        onClose={() => setSupModal(false)}
        title={editingSup ? 'Edit Supplier' : 'Add New Supplier'}
      >
        <form onSubmit={handleSaveSup} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Company Name"
            value={supForm.companyName}
            onChange={(e) => setSupForm({ ...supForm, companyName: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Contact Person Name"
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Phone"
              value={supForm.phone}
              onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              placeholder="Email"
              value={supForm.email}
              onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="GST Number"
              value={supForm.gstNumber}
              onChange={(e) => setSupForm({ ...supForm, gstNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Products Supplied (comma separated)"
            value={supForm.productsSupplied}
            onChange={(e) => setSupForm({ ...supForm, productsSupplied: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Address"
            value={supForm.address}
            onChange={(e) => setSupForm({ ...supForm, address: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSupModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white">
              Save Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Purchase Modal */}
      <Modal
        isOpen={purModal}
        onClose={() => setPurModal(false)}
        title="Record Supplier Purchase"
        subtitle="Receiving a purchase automatically increments inventory stock."
      >
        <form onSubmit={handleCreatePurchase} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Supplier</label>
              <select
                required
                value={purForm.supplierId}
                onChange={(e) => setPurForm({ ...purForm, supplierId: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Vendor Invoice #
              </label>
              <input
                type="text"
                value={purForm.invoiceRef}
                onChange={(e) => setPurForm({ ...purForm, invoiceRef: e.target.value })}
                placeholder="INV-123"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-600">Items</label>
            {purForm.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <select
                  value={item.ingredientId}
                  onChange={(e) => {
                    const updated = [...purForm.items];
                    const ing = ingredients.find((i) => i._id === e.target.value);
                    updated[idx] = {
                      ...updated[idx],
                      ingredientId: e.target.value,
                      unitCost: ing?.costPerUnit || 0,
                    };
                    setPurForm({ ...purForm, items: updated });
                  }}
                  className="col-span-6 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                >
                  {ingredients.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.name} ({i.unit})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => {
                    const updated = [...purForm.items];
                    updated[idx].quantity = Number(e.target.value);
                    setPurForm({ ...purForm, items: updated });
                  }}
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Cost"
                  value={item.unitCost}
                  onChange={(e) => {
                    const updated = [...purForm.items];
                    updated[idx].unitCost = Number(e.target.value);
                    setPurForm({ ...purForm, items: updated });
                  }}
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPurModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white">
              Receive & Restock
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

