import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [orderType, setOrderType] = useState('Takeaway');
  const [tables, setTables] = useState([]);
  const [tableId, setTableId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [payNow, setPayNow] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (items.length === 0) {
      navigate('/cart');
      return;
    }
    api.get('/tables', { params: { activeOnly: true } }).then((res) => {
      const free = (res.data.data || []).filter((t) => t.status === 'Available');
      setTables(free);
      setTableId(free[0]?._id || '');
    });
  }, [items.length, navigate]);

  const gst = subtotal * 0.05;
  const total = subtotal + gst;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const orderRes = await api.post('/orders', {
        items: items.map((i) => ({
          foodId: i._id,
          quantity: i.quantity,
          specialInstructions: i.specialInstructions || '',
        })),
        orderType,
        tableId: orderType === 'Dine-In' ? tableId : null,
        deliveryAddress: orderType === 'Delivery' ? deliveryAddress : '',
        notes,
      });

      const createdOrder = orderRes.data.data;

      if (payNow) {
        await api.post('/payments', {
          orderId: createdOrder._id,
          paymentMethod,
          confirmPayment: true,
          markOrderCompleted: false,
        });
      }

      clearCart();
      toast.success(`Order ${createdOrder.orderNumber} placed successfully!`);
      navigate('/my-orders');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Checkout & Order Confirmation</h1>

      <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-bold text-slate-900">1. Select Dining / Fulfillment Type</h2>
            <div className="grid grid-cols-3 gap-3">
              {['Dine-In', 'Takeaway', 'Delivery'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`rounded-xl border py-3 text-sm font-bold transition ${
                    orderType === type
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {orderType === 'Dine-In' && (
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Select Available Table
                </label>
                <select
                  required
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  {tables.length === 0 && <option value="">No available tables right now</option>}
                  {tables.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.tableNumber} — {t.capacity} Seats ({t.location})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {orderType === 'Delivery' && (
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Delivery Address
                </label>
                <textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter complete delivery address..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Order Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any allergy notes or cutlery preferences..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-bold text-slate-900">2. Payment Preference</h2>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="radio"
                  checked={payNow}
                  onChange={() => setPayNow(true)}
                  className="accent-orange-500"
                />
                Pay Now (Simulated UPI / Card)
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="radio"
                  checked={!payNow}
                  onChange={() => setPayNow(false)}
                  className="accent-orange-500"
                />
                Pay at Counter / Cash on Delivery
              </label>
            </div>

            {payNow && (
              <div className="grid grid-cols-3 gap-3 pt-2">
                {['UPI', 'Card', 'Cash'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                      paymentMethod === m
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" /> {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-bold text-slate-900">Order Summary</h2>
          <div className="space-y-2 border-b border-slate-100 pb-4 text-xs text-slate-600">
            {items.map((i) => (
              <div key={i._id} className="flex justify-between">
                <span>
                  {i.quantity} × {i.name}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(i.price * i.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST (5%)</span>
              <span>{formatCurrency(gst)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-slate-900">
              <span>Total Payable</span>
              <span className="text-orange-600">{formatCurrency(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || (orderType === 'Dine-In' && !tableId)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'Placing Order...' : 'Confirm & Place Order'}
          </button>
        </div>
      </form>
    </div>
  );
}

