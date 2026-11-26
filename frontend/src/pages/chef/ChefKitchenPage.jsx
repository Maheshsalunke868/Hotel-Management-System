import { useEffect, useState } from 'react';
import { ChefHat, Clock, Flame, CheckCircle2, BellRing } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDateTime } from '../../utils/format';

export default function ChefKitchenPage() {
  const socket = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadQueue = async () => {
    try {
      const res = await api.get('/orders/kitchen');
      setOrders(res.data.data || []);
    } catch {
      toast.error('Failed to load kitchen queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNew = (order) => {
      toast.success(`Incoming Kitchen Order: ${order.orderNumber}`, { icon: '🔔' });
      loadQueue();
    };
    const onUpdated = () => loadQueue();

    socket.on('order:created', onNew);
    socket.on('order:statusUpdated', onUpdated);
    return () => {
      socket.off('order:created', onNew);
      socket.off('order:statusUpdated', onUpdated);
    };
  }, [socket]);

  const updateKitchenStatus = async (orderId, nextStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(`Order marked as ${nextStatus}`);
      loadQueue();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  if (loading) return <LoadingSpinner text="Loading Kitchen Display System..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-white">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Chef Kitchen Display (KDS)</h1>
            <p className="text-sm text-slate-500">
              Real-time incoming order tickets, prep timers, and special instructions.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
          <BellRing className="h-4 w-4" />
          Live Socket.IO Connected • {orders.length} Active Ticket(s)
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">All Caught Up!</h3>
          <p className="text-sm text-slate-500">No pending or cooking orders in the kitchen queue.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const maxPrep = Math.max(...order.items.map((i) => i.preparationTime || 15));
            return (
              <div
                key={order._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-base font-extrabold text-slate-900">
                        {order.orderNumber}
                      </span>
                      <p className="text-xs font-medium text-slate-500">
                        {order.orderType}{' '}
                        {order.table ? `• Table ${order.table.tableNumber}` : ''} •{' '}
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs font-bold text-orange-600">
                    <Clock className="h-4 w-4" />
                    Estimated Prep Time: {maxPrep} mins
                  </div>

                  <ul className="mt-3 space-y-2.5">
                    {order.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">
                            {item.quantity} × {item.name}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              item.isVeg
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {item.isVeg ? 'VEG' : 'NON-VEG'}
                          </span>
                        </div>
                        {item.specialInstructions && (
                          <p className="mt-1 text-xs font-semibold text-amber-700">
                            Note: {item.specialInstructions}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
                      Order Note: {order.notes}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {order.status === 'Pending' && (
                    <button
                      onClick={() => updateKitchenStatus(order._id, 'Confirmed')}
                      className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
                    >
                      Accept Order
                    </button>
                  )}
                  {['Pending', 'Confirmed'].includes(order.status) && (
                    <button
                      onClick={() => updateKitchenStatus(order._id, 'Preparing')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2 text-xs font-bold text-white hover:bg-orange-600 transition"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Start Preparing
                    </button>
                  )}
                  {order.status === 'Preparing' && (
                    <button
                      onClick={() => updateKitchenStatus(order._id, 'Ready')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Ready
                    </button>
                  )}
                  {order.status === 'Ready' && (
                    <button
                      onClick={() => updateKitchenStatus(order._id, 'Served')}
                      className="flex-1 rounded-xl bg-[#0f172a] py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
                    >
                      Mark Served
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

