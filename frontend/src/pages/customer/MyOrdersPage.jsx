import { useEffect, useState } from 'react';
import { Package, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function MyOrdersPage() {
  const socket = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    try {
      const res = await api.get('/orders', { params: { limit: 30 } });
      setOrders(res.data.data || []);
    } catch {
      toast.error('Failed to load your orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = (updated) => {
      setOrders((prev) =>
        prev.map((o) => (o._id === updated._id ? { ...o, status: updated.status, paymentStatus: updated.paymentStatus } : o))
      );
      toast.success(`Order ${updated.orderNumber} is now ${updated.status}`);
    };
    socket.on('order:statusUpdated', onUpdate);
    return () => socket.off('order:statusUpdated', onUpdate);
  }, [socket]);

  const cancelOrder = async (id) => {
    try {
      await api.patch(`/orders/${id}/status`, { status: 'Cancelled' });
      toast.success('Order cancelled');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel order');
    }
  };

  const downloadInvoice = async (orderId) => {
    try {
      const res = await api.get(`/payments/invoice/${orderId}`);
      const { restaurant, order, payment } = res.data.data;
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(restaurant.name, 14, 18);
      doc.setFontSize(10);
      doc.text(`Order #: ${order.orderNumber} | Invoice #: ${payment?.invoiceNumber || 'Pending'}`, 14, 28);
      autoTable(doc, {
        startY: 36,
        head: [['Dish', 'Qty', 'Rate', 'Total']],
        body: order.items.map((i) => [i.name, i.quantity, i.price.toFixed(2), i.subtotal.toFixed(2)]),
      });
      const y = doc.lastAutoTable.finalY + 10;
      doc.text(`Grand Total (incl. GST): INR ${order.totalAmount.toFixed(2)}`, 14, y);
      doc.save(`${order.orderNumber}.pdf`);
      toast.success('Invoice downloaded');
    } catch {
      toast.error('Failed to download invoice');
    }
  };

  if (loading) return <LoadingSpinner text="Loading your orders..." />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">My Orders & Live Tracking</h1>
        <p className="text-sm text-slate-500">
          Track real-time kitchen preparation updates and download your invoices.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <p className="mt-2 font-semibold">You haven’t placed any orders yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-slate-900">{o.orderNumber}</h3>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(o.createdAt)} • {o.orderType}{' '}
                    {o.table ? `(Table ${o.table.tableNumber})` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.paymentStatus} />
                  <StatusBadge status={o.status} />
                </div>
              </div>

              <div className="space-y-1 text-sm text-slate-700">
                {o.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {item.quantity} × {item.name}
                    </span>
                    <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="text-sm font-extrabold text-slate-900">
                  Total (incl. {o.taxRate}% GST):{' '}
                  <span className="text-orange-600">{formatCurrency(o.totalAmount)}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => downloadInvoice(o._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Invoice PDF
                  </button>
                  {o.status === 'Pending' && (
                    <button
                      onClick={() => cancelOrder(o._id)}
                      className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

