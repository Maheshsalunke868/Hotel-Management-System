import { useEffect, useState } from 'react';
import { Receipt, CreditCard, Printer, Download, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function BillingPaymentPage() {
  const [tab, setTab] = useState('pending');
  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Payment settlement modal
  const [payOrder, setPayOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  // Invoice preview modal
  const [invoiceData, setInvoiceData] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, payRes] = await Promise.all([
        api.get('/orders', { params: { paymentStatus: 'Pending', limit: 50 } }),
        api.get('/payments', { params: { limit: 50 } }),
      ]);
      setUnpaidOrders((ordRes.data.data || []).filter((o) => o.status !== 'Cancelled'));
      setPayments(payRes.data.data || []);
    } catch {
      toast.error('Failed to load billing records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPayModal = (order) => {
    setPayOrder(order);
    setPaymentMethod('UPI');
    setDiscountPercent(order.discountPercent || 0);
    setTransactionId('');
    setNotes('');
  };

  const handleSettle = async (confirmPayment) => {
    if (!payOrder) return;
    setProcessing(true);
    try {
      const res = await api.post('/payments', {
        orderId: payOrder._id,
        paymentMethod,
        confirmPayment,
        transactionId,
        discountPercent: Number(discountPercent),
        notes,
      });
      toast.success(`Invoice ${res.data.data.invoiceNumber} settled!`);
      setPayOrder(null);
      loadData();
      openInvoice(payOrder._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
      loadData();
    } finally {
      setProcessing(false);
    }
  };

  const openInvoice = async (orderId) => {
    try {
      const res = await api.get(`/payments/invoice/${orderId}`);
      setInvoiceData(res.data.data);
    } catch {
      toast.error('Failed to load invoice');
    }
  };

  const downloadPdfInvoice = () => {
    if (!invoiceData) return;
    const { restaurant, order, payment } = invoiceData;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text(restaurant.name, 14, 20);
    doc.setFontSize(10);
    doc.text(restaurant.address, 14, 27);
    doc.text(`Phone: ${restaurant.phone} | GSTIN: ${restaurant.gstin}`, 14, 33);

    doc.setFontSize(12);
    doc.text(`Invoice #: ${payment?.invoiceNumber || 'UNPAID-PREVIEW'}`, 14, 46);
    doc.text(`Order #: ${order.orderNumber}`, 14, 53);
    doc.text(`Customer: ${order.customerName}`, 120, 46);
    doc.text(`Date: ${formatDateTime(payment?.paidAt || order.createdAt)}`, 120, 53);

    autoTable(doc, {
      startY: 62,
      head: [['Item', 'Qty', 'Rate (INR)', 'Amount (INR)']],
      body: order.items.map((i) => [
        i.name,
        i.quantity,
        i.price.toFixed(2),
        i.subtotal.toFixed(2),
      ]),
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.text(`Subtotal: INR ${order.subtotal.toFixed(2)}`, 135, finalY);
    doc.text(`Discount (${order.discountPercent}%): -INR ${order.discountAmount.toFixed(2)}`, 135, finalY + 6);
    doc.text(`GST (${order.taxRate}%): INR ${order.taxAmount.toFixed(2)}`, 135, finalY + 12);
    doc.setFontSize(12);
    doc.text(`Grand Total: INR ${order.totalAmount.toFixed(2)}`, 135, finalY + 20);

    if (payment) {
      doc.setFontSize(10);
      doc.text(
        `Payment Method: ${payment.paymentMethod} | Status: ${payment.paymentStatus}`,
        14,
        finalY + 20
      );
    }

    doc.save(`${payment?.invoiceNumber || order.orderNumber}.pdf`);
    toast.success('PDF invoice downloaded');
  };

  const handleRefund = async (paymentId) => {
    try {
      await api.patch(`/payments/${paymentId}/refund`, { reason: 'Refunded from Cashier Billing' });
      toast.success('Payment refunded');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Refund failed');
    }
  };

  if (loading) return <LoadingSpinner text="Loading billing & invoices..." />;

  const calcPreview = () => {
    if (!payOrder) return { discAmt: 0, taxAmt: 0, total: 0 };
    const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
    const discAmt = (payOrder.subtotal * discPct) / 100;
    const taxable = payOrder.subtotal - discAmt;
    const taxAmt = (taxable * (payOrder.taxRate || 5)) / 100;
    return { discAmt, taxAmt, total: taxable + taxAmt };
  };

  const preview = calcPreview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Billing & Payment Management</h1>
        <p className="text-sm text-slate-500">
          Settle pending bills via Cash, UPI, or Card, print thermal/A4 invoices, and download PDF receipts.
        </p>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('pending')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'pending' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Pending Bills ({unpaidOrders.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'history' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Payment History ({payments.length})
        </button>
      </div>

      {tab === 'pending' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {unpaidOrders.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-slate-500">
              All active orders have been settled!
            </div>
          ) : (
            unpaidOrders.map((o) => (
              <div
                key={o._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900">{o.orderNumber}</h3>
                      <p className="text-xs text-slate-500">
                        {o.customerName} • {o.orderType}{' '}
                        {o.table ? `(Table ${o.table.tableNumber})` : ''}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>

                  <div className="mt-3 space-y-1 border-y border-slate-100 py-3 text-xs text-slate-600">
                    {o.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.quantity} × {item.name}
                        </span>
                        <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm font-extrabold text-slate-900">
                    <span>Payable Total (incl. {o.taxRate}% GST)</span>
                    <span className="text-orange-600">{formatCurrency(o.totalAmount)}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => openPayModal(o)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition"
                  >
                    <CreditCard className="h-4 w-4" />
                    Collect Payment
                  </button>
                  <button
                    onClick={() => openInvoice(o._id)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Bill
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{p.invoiceNumber}</td>
                  <td className="px-4 py-3 text-slate-700">{p.order?.orderNumber || '-'}</td>
                  <td className="px-4 py-3 font-semibold">{p.paymentMethod}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.paymentStatus} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(p.createdAt)}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {p.order && (
                      <button
                        onClick={() => openInvoice(p.order._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                      >
                        <Receipt className="h-3.5 w-3.5 text-orange-500" />
                        Invoice
                      </button>
                    )}
                    {p.paymentStatus === 'Paid' && (
                      <button
                        onClick={() => handleRefund(p._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment Modal */}
      <Modal
        isOpen={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        title={`Settle Bill — ${payOrder?.orderNumber || ''}`}
        subtitle="Confirm valid payment confirmation before marking invoice as Paid."
      >
        {payOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {['Cash', 'UPI', 'Card'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                    paymentMethod === method
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Discount (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Reference / Txn ID
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Optional (auto-generated)"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1.5 border border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(payOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({discountPercent || 0}%)</span>
                <span>-{formatCurrency(preview.discAmt)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST ({payOrder.taxRate}%)</span>
                <span>{formatCurrency(preview.taxAmt)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Final Amount</span>
                <span className="text-orange-600">{formatCurrency(preview.total)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSettle(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm & Mark Paid
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSettle(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" />
                Simulate Failed
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Invoice Modal */}
      <Modal
        isOpen={Boolean(invoiceData)}
        onClose={() => setInvoiceData(null)}
        title="Tax Invoice"
        maxWidth="max-w-xl"
      >
        {invoiceData && (
          <div className="space-y-4">
            <div className="text-center border-b border-slate-200 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                {invoiceData.restaurant.name}
              </h3>
              <p className="text-xs text-slate-500">{invoiceData.restaurant.address}</p>
              <p className="text-xs text-slate-500">
                GSTIN: {invoiceData.restaurant.gstin} • Ph: {invoiceData.restaurant.phone}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
              <p>
                <span className="font-bold">Invoice #:</span>{' '}
                {invoiceData.payment?.invoiceNumber || 'Pending Payment'}
              </p>
              <p>
                <span className="font-bold">Order #:</span> {invoiceData.order.orderNumber}
              </p>
              <p>
                <span className="font-bold">Customer:</span> {invoiceData.order.customerName}
              </p>
              <p>
                <span className="font-bold">Method:</span>{' '}
                {invoiceData.payment?.paymentMethod || 'Unpaid'} (
                {invoiceData.payment?.paymentStatus || 'Pending'})
              </p>
            </div>

            <table className="w-full text-xs border-y border-slate-200">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceData.order.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-medium">{item.name}</td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right">{formatCurrency(item.price)}</td>
                    <td className="py-2 text-right font-semibold">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1 text-xs text-right">
              <p>Subtotal: {formatCurrency(invoiceData.order.subtotal)}</p>
              <p>Discount: -{formatCurrency(invoiceData.order.discountAmount)}</p>
              <p>GST ({invoiceData.order.taxRate}%): {formatCurrency(invoiceData.order.taxAmount)}</p>
              <p className="text-base font-extrabold text-slate-900 pt-1">
                Grand Total: {formatCurrency(invoiceData.order.totalAmount)}
              </p>
            </div>

            <div className="no-print flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Print Invoice
              </button>
              <button
                onClick={downloadPdfInvoice}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

