import { useEffect, useState } from 'react';
import { Plus, Armchair, CalendarClock, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function TableReservationPage() {
  const { user } = useAuth();
  const canEditTables = ['Admin', 'Manager'].includes(user?.role);

  const [tab, setTab] = useState('tables');
  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [tableForm, setTableForm] = useState({
    tableNumber: '',
    name: '',
    capacity: 4,
    location: 'Main Hall',
    status: 'Available',
  });

  const [resModalOpen, setResModalOpen] = useState(false);
  const [resForm, setResForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    reservationDate: new Date().toISOString().split('T')[0],
    timeSlot: '19:30',
    guestCount: 2,
    tableId: '',
    specialRequests: '',
  });
  const [availTables, setAvailTables] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, rRes] = await Promise.all([
        api.get('/tables'),
        api.get('/reservations', { params: { limit: 50 } }),
      ]);
      setTables(tRes.data.data || []);
      setReservations(rRes.data.data || []);
    } catch {
      toast.error('Failed to load tables and reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openTableModal = (t = null) => {
    setEditingTable(t);
    if (t) {
      setTableForm({
        tableNumber: t.tableNumber,
        name: t.name,
        capacity: t.capacity,
        location: t.location,
        status: t.status,
      });
    } else {
      setTableForm({
        tableNumber: `T-0${tables.length + 1}`,
        name: '',
        capacity: 4,
        location: 'Main Hall',
        status: 'Available',
      });
    }
    setTableModalOpen(true);
  };

  const handleSaveTable = async (e) => {
    e.preventDefault();
    try {
      if (editingTable) {
        await api.put(`/tables/${editingTable._id}`, tableForm);
        toast.success('Table updated');
      } else {
        await api.post('/tables', tableForm);
        toast.success('Table added');
      }
      setTableModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save table');
    }
  };

  const handleReleaseTable = async (id) => {
    try {
      await api.patch(`/tables/${id}/release`);
      toast.success('Table released to Available');
      loadData();
    } catch {
      toast.error('Failed to release table');
    }
  };

  const handleTableStatusChange = async (id, status) => {
    try {
      await api.put(`/tables/${id}`, { status });
      toast.success(`Table status set to ${status}`);
      loadData();
    } catch {
      toast.error('Update failed');
    }
  };

  const checkAvail = async (date = resForm.reservationDate, slot = resForm.timeSlot, guests = resForm.guestCount) => {
    try {
      const res = await api.get('/reservations/availability', {
        params: { date, timeSlot: slot, guestCount: guests },
      });
      const list = res.data.data || [];
      setAvailTables(list);
      setResForm((f) => ({ ...f, tableId: list[0]?._id || '' }));
    } catch {
      toast.error('Failed to check table availability');
    }
  };

  const openResModal = () => {
    setResModalOpen(true);
    checkAvail();
  };

  const handleCreateReservation = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reservations', resForm);
      toast.success('Reservation confirmed!');
      setResModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    }
  };

  const handleResStatus = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      toast.success(`Reservation ${status}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update reservation');
    }
  };

  if (loading) return <LoadingSpinner text="Loading floor plan & reservations..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Tables & Reservations</h1>
          <p className="text-sm text-slate-500">
            Track live dining table availability, prevent double bookings, and manage reservations.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={openResModal}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CalendarClock className="h-4 w-4 text-orange-500" />
            New Reservation
          </button>
          {canEditTables && (
            <button
              onClick={() => openTableModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              Add Table
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('tables')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'tables' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Floor Tables ({tables.length})
        </button>
        <button
          onClick={() => setTab('reservations')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'reservations' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Reservations ({reservations.length})
        </button>
      </div>

      {tab === 'tables' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tables.map((t) => (
            <div
              key={t._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-orange-400">
                      <Armchair className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900">{t.tableNumber}</h3>
                      <p className="text-xs text-slate-500">{t.location}</p>
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>

                <div className="mt-4 space-y-1 text-xs text-slate-600">
                  <p>
                    Capacity: <span className="font-bold text-slate-900">{t.capacity} Seats</span>
                  </p>
                  {t.name && <p>Label: {t.name}</p>}
                  {t.currentOrder && (
                    <p className="font-semibold text-orange-600">
                      Active Order: {t.currentOrder.orderNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <select
                  value={t.status}
                  onChange={(e) => handleTableStatusChange(t._id, e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold"
                >
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Cleaning">Cleaning</option>
                </select>
                {t.status !== 'Available' && (
                  <button
                    onClick={() => handleReleaseTable(t._id)}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                  >
                    Release
                  </button>
                )}
                {canEditTables && (
                  <button
                    onClick={() => openTableModal(t)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date & Slot</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservations.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{r.reservationCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{r.customerName}</p>
                    <p className="text-xs text-slate-500">{r.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {r.reservationDate} at <span className="font-bold">{r.timeSlot}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{r.table?.tableNumber || '-'}</td>
                  <td className="px-4 py-3">{r.guestCount}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    {r.status === 'Confirmed' && (
                      <button
                        onClick={() => handleResStatus(r._id, 'Seated')}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        <Check className="h-3 w-3" /> Seat
                      </button>
                    )}
                    {r.status === 'Seated' && (
                      <button
                        onClick={() => handleResStatus(r._id, 'Completed')}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                      >
                        Complete
                      </button>
                    )}
                    {!['Completed', 'Cancelled'].includes(r.status) && (
                      <button
                        onClick={() => handleResStatus(r._id, 'Cancelled')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                      >
                        <X className="h-3 w-3" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Modal */}
      <Modal
        isOpen={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        title={editingTable ? 'Edit Table' : 'Add Restaurant Table'}
      >
        <form onSubmit={handleSaveTable} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Table Number
              </label>
              <input
                type="text"
                required
                value={tableForm.tableNumber}
                onChange={(e) => setTableForm({ ...tableForm, tableNumber: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Capacity (Seats)
              </label>
              <input
                type="number"
                min="1"
                max="20"
                required
                value={tableForm.capacity}
                onChange={(e) => setTableForm({ ...tableForm, capacity: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Label</label>
            <input
              type="text"
              value={tableForm.name}
              onChange={(e) => setTableForm({ ...tableForm, name: e.target.value })}
              placeholder="Window Cozy 4"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Zone</label>
            <select
              value={tableForm.location}
              onChange={(e) => setTableForm({ ...tableForm, location: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="Main Hall">Main Hall</option>
              <option value="Window Side">Window Side</option>
              <option value="Outdoor Patio">Outdoor Patio</option>
              <option value="VIP Lounge">VIP Lounge</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTableModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600"
            >
              Save Table
            </button>
          </div>
        </form>
      </Modal>

      {/* Reservation Modal */}
      <Modal
        isOpen={resModalOpen}
        onClose={() => setResModalOpen(false)}
        title="Book Table Reservation"
      >
        <form onSubmit={handleCreateReservation} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={resForm.customerName}
                onChange={(e) => setResForm({ ...resForm, customerName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Phone</label>
              <input
                type="text"
                required
                value={resForm.customerPhone}
                onChange={(e) => setResForm({ ...resForm, customerPhone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Date</label>
              <input
                type="date"
                required
                value={resForm.reservationDate}
                onChange={(e) => {
                  const d = e.target.value;
                  setResForm({ ...resForm, reservationDate: d });
                  checkAvail(d, resForm.timeSlot, resForm.guestCount);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Time</label>
              <input
                type="time"
                required
                value={resForm.timeSlot}
                onChange={(e) => {
                  const s = e.target.value;
                  setResForm({ ...resForm, timeSlot: s });
                  checkAvail(resForm.reservationDate, s, resForm.guestCount);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Guests</label>
              <input
                type="number"
                min="1"
                max="20"
                required
                value={resForm.guestCount}
                onChange={(e) => {
                  const g = Number(e.target.value);
                  setResForm({ ...resForm, guestCount: g });
                  checkAvail(resForm.reservationDate, resForm.timeSlot, g);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Available Tables ({availTables.length} free)
            </label>
            <select
              required
              value={resForm.tableId}
              onChange={(e) => setResForm({ ...resForm, tableId: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {availTables.length === 0 && <option value="">No tables available for this slot</option>}
              {availTables.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.tableNumber} ({t.capacity} seats • {t.location})
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Special requests (optional)"
            value={resForm.specialRequests}
            onChange={(e) => setResForm({ ...resForm, specialRequests: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!resForm.tableId}
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

