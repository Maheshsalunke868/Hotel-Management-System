import { useEffect, useState } from 'react';
import { Plus, Search, Minus, Trash2, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Served',
  'Completed',
  'Cancelled',
];

export default function OrderManagementPage() {
  const { user } = useAuth();
  const socket = useSocket();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  // POS Modal state
  const [posOpen, setPosOpen] = useState(false);
  const [foods, setFoods] = useState([]);
  const [tables, setTables] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [posSearch, setPosSearch] = useState('');
  const [orderType, setOrderType] = useState('Dine-In');
  const [tableId, setTableId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: statusFilter || undefined,
          orderType: typeFilter || undefined,
        },
      });
      setOrders(res.data.data || []);
      setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => loadOrders();
    socket.on('order:created', onUpdate);
    socket.on('order:statusUpdated', onUpdate);
    return () => {
      socket.off('order:created', onUpdate);
      socket.off('order:statusUpdated', onUpdate);
    };
  }, [socket, page, search, statusFilter, typeFilter]);

  const openPosModal = async () => {
    try {
      const [foodRes, tableRes, custRes] = await Promise.all([
        api.get('/foods', { params: { isAvailable: true, limit: 100 } }),
        api.get('/tables', { params: { activeOnly: true } }),
        api.get('/users/customers', { params: { limit: 100 } }),
      ]);
      setFoods(foodRes.data.data || []);
      const availTables = (tableRes.data.data || []).filter((t) => t.status !== 'Occupied');
      setTables(availTables);
      setTableId(availTables[0]?._id || '');
      setCustomers(custRes.data.data || []);
      setCart([]);
      setDiscountPercent(0);
      setNotes('');
      setPosOpen(true);
    } catch {
      toast.error('Failed to load POS resources');
    }
  };

  const addPosItem = (food) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.foodId === food._id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { foodId: food._id, name: food.name, price: food.price, quantity: 1, specialInstructions: '' }];
    });
  };

  const updatePosQty = (foodId, qty) => {
    if (qty < 1) {
      setCart((prev) => prev.filter((i) => i.foodId !== foodId));
      return;
    }
    setCart((prev) => prev.map((i) => (i.foodId === foodId ? { ...i, quantity: qty } : i)));
  };

  const posSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const posDiscount = (posSubtotal * Math.min(100, Math.max(0, Number(discountPercent) || 0))) / 100;
  const posTax = ((posSubtotal - posDiscount) * 5) / 100;
  const posTotal = posSubtotal - posDiscount + posTax;

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error('Please add at least one food item');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/orders', {
        items: cart,
        orderType,
        tableId: orderType === 'Dine-In' ? tableId : null,
        customerId: customerId || null,
        customerName,
        deliveryAddress,
        discountPercent: ['Admin', 'Manager', 'Cashier'].includes(user?.role) ? discountPercent : 0,
        notes,
      });
      toast.success('Order created and sent to kitchen!');
      setPosOpen(false);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      toast.success(`Order updated to ${newStatus}`);
      if (res.data.data?.lowStockAlerts?.length > 0) {
        toast.error(
          `Inventory low stock: ${res.data.data.lowStockAlerts.map((a) => a.name).join(', ')}`
        );
      }
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Order Management & POS</h1>
          <p className="text-sm text-slate-500">
            Create dine-in, takeaway, or delivery orders with automatic GST and real-time kitchen sync.
          </p>
        </div>
        <button
          onClick={openPosModal}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 transition"
        >
          <Plus className="h-4 w-4" />
          New POS Order
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by order number or customer..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => {
            setPage(1);
            setTypeFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Order Types</option>
          <option value="Dine-In">Dine-In</option>
          <option value="Takeaway">Takeaway</option>
          <option value="Delivery">Delivery</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        {loading ? (
          <LoadingSpinner text="Loading orders..." />
        ) : orders.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 font-semibold">No orders found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-2">Order #</th>
                  <th className="py-3 px-2">Customer & Table</th>
                  <th className="py-3 px-2">Items</th>
                  <th className="py-3 px-2">Total (incl. GST)</th>
                  <th className="py-3 px-2">Payment</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2">
                      <p className="font-bold text-slate-900">{o.orderNumber}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(o.createdAt)}</p>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-semibold text-slate-800">{o.customerName}</p>
                      <p className="text-xs text-slate-500">
                        {o.orderType} {o.table ? `• Table ${o.table.tableNumber}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-2 text-xs text-slate-600 max-w-xs">
                      {o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td className="py-3 px-2 font-bold text-slate-900">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td className="py-3 px-2">
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="py-3 px-2">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="py-3 px-2 text-right">
                      <select
                        value={o.status}
                        disabled={['Completed', 'Cancelled'].includes(o.status)}
                        onChange={(e) => handleStatusChange(o._id, e.target.value)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold disabled:bg-slate-100"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPageChange={setPage} />
      </div>

      {/* POS New Order Modal */}
      <Modal
        isOpen={posOpen}
        onClose={() => setPosOpen(false)}
        title="Create New POS Order"
        subtitle="Prices, GST (5%), and totals are verified securely on the backend."
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleCreateOrder} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Food Picker */}
          <div className="lg:col-span-7 space-y-3">
            <input
              type="text"
              value={posSearch}
              onChange={(e) => setPosSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <div className="grid max-h-96 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2 pr-1">
              {foods
                .filter((f) => f.name.toLowerCase().includes(posSearch.toLowerCase()))
                .map((food) => (
                  <button
                    key={food._id}
                    type="button"
                    onClick={() => addPosItem(food)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-left hover:border-orange-400 hover:bg-orange-50/40 transition"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{food.name}</p>
                      <p className="text-xs text-slate-500">
                        {food.isVeg ? 'Veg' : 'Non-Veg'} • {food.preparationTime}m
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-orange-600">
                      {formatCurrency(food.price)}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          {/* Right: Order Details & Cart */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600">
                    Order Type
                  </label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="Dine-In">Dine-In</option>
                    <option value="Takeaway">Takeaway</option>
                    <option value="Delivery">Delivery</option>
                  </select>
                </div>

                {orderType === 'Dine-In' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-600">
                      Table
                    </label>
                    <select
                      required
                      value={tableId}
                      onChange={(e) => setTableId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                    >
                      {tables.length === 0 && <option value="">No free tables</option>}
                      {tables.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.tableNumber} ({t.capacity} seats)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600">
                    Registered Customer
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomerId(val);
                      const found = customers.find((c) => c._id === val);
                      setCustomerName(found ? found.name : 'Walk-in Guest');
                      if (found?.address) setDeliveryAddress(found.address);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">Walk-in Guest</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              {orderType === 'Delivery' && (
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Delivery address..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                />
              )}

              {/* Cart Items */}
              <div className="max-h-44 overflow-y-auto space-y-2 border-y border-slate-200 py-2">
                {cart.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    Click dishes on the left to add them
                  </p>
                ) : (
                  cart.map((item) => (
                    <div key={item.foodId} className="rounded-lg bg-white p-2 border border-slate-200">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 truncate">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updatePosQty(item.foodId, item.quantity - 1)}
                            className="rounded bg-slate-100 p-1 hover:bg-slate-200"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updatePosQty(item.foodId, item.quantity + 1)}
                            className="rounded bg-slate-100 p-1 hover:bg-slate-200"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updatePosQty(item.foodId, 0)}
                            className="text-rose-500 ml-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="Special instructions (e.g. less spicy)"
                        value={item.specialInstructions}
                        onChange={(e) =>
                          setCart((prev) =>
                            prev.map((c) =>
                              c.foodId === item.foodId
                                ? { ...c, specialInstructions: e.target.value }
                                : c
                            )
                          )
                        }
                        className="mt-1.5 w-full rounded border border-slate-100 bg-slate-50 px-2 py-1 text-[11px]"
                      />
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {['Admin', 'Manager', 'Cashier'].includes(user?.role) && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-600">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
                <div className="col-span-2">
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Kitchen notes..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(posSubtotal)}</span>
              </div>
              {posDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount ({discountPercent}%)</span>
                  <span>-{formatCurrency(posDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>GST (5%)</span>
                <span>{formatCurrency(posTax)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span className="text-orange-600">{formatCurrency(posTotal)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="mt-2 w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 transition"
              >
                {submitting ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

