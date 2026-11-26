import { useEffect, useState } from 'react';
import { CalendarClock, Users, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function CustomerReservationPage() {
  const { user } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [guestCount, setGuestCount] = useState(2);
  const [availableTables, setAvailableTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [myReservations, setMyReservations] = useState([]);
  const [checking, setChecking] = useState(false);
  const [booking, setBooking] = useState(false);

  const checkTables = async () => {
    setChecking(true);
    try {
      const res = await api.get('/reservations/availability', {
        params: { date, timeSlot, guestCount },
      });
      const list = res.data.data || [];
      setAvailableTables(list);
      setSelectedTable(list[0]?._id || '');
    } catch {
      toast.error('Failed to check table availability');
    } finally {
      setChecking(false);
    }
  };

  const loadMyReservations = async () => {
    if (!user) return;
    try {
      const res = await api.get('/reservations');
      setMyReservations(res.data.data || []);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    checkTables();
    loadMyReservations();
  }, [user]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to confirm your table reservation');
      return;
    }
    setBooking(true);
    try {
      await api.post('/reservations', {
        tableId: selectedTable,
        reservationDate: date,
        timeSlot,
        guestCount,
        customerName: customerName || user.name,
        customerPhone: customerPhone || user.phone || 'N/A',
        specialRequests,
      });
      toast.success('Table reserved successfully!');
      setSpecialRequests('');
      checkTables();
      loadMyReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status: 'Cancelled' });
      toast.success('Reservation cancelled');
      checkTables();
      loadMyReservations();
    } catch {
      toast.error('Could not cancel reservation');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Reserve a Table</h1>
        <p className="text-sm text-slate-500">
          Choose your preferred date, time, and party size to see real-time table availability.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <form
          onSubmit={handleBook}
          className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Date</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Time Slot</label>
              <input
                type="time"
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Guests</label>
              <input
                type="number"
                min="1"
                max="12"
                required
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={checkTables}
            disabled={checking}
            className="inline-flex items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100"
          >
            <CalendarClock className="h-4 w-4" />
            {checking ? 'Checking Availability...' : 'Check Table Availability'}
          </button>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-2">
              Available Tables ({availableTables.length} found)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availableTables.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedTable(t._id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    selectedTable === t._id
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{t.tableNumber}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Users className="h-3.5 w-3.5" /> {t.capacity} seats
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{t.location}</p>
                </button>
              ))}
              {availableTables.length === 0 && (
                <p className="col-span-2 text-sm text-rose-600">
                  No tables available for this time slot and party size. Try another time.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Your Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Phone Number"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <input
            type="text"
            placeholder="Special requests (e.g., Birthday cake, Window seat)"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />

          {user ? (
            <button
              type="submit"
              disabled={booking || !selectedTable}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {booking ? 'Confirming...' : 'Confirm Reservation'}
            </button>
          ) : (
            <Link
              to="/login"
              className="block w-full rounded-xl bg-[#0f172a] py-3 text-center text-sm font-bold text-white hover:bg-slate-800"
            >
              Sign In to Complete Booking
            </Link>
          )}
        </form>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Your Reservation History</h2>
          {!user ? (
            <p className="text-sm text-slate-500">Sign in to view your upcoming and past bookings.</p>
          ) : myReservations.length === 0 ? (
            <p className="text-sm text-slate-500">No table reservations found.</p>
          ) : (
            myReservations.map((r) => (
              <div key={r._id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{r.reservationCode}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-slate-600">
                  {r.reservationDate} at <b>{r.timeSlot}</b> • Table{' '}
                  <b>{r.table?.tableNumber}</b> ({r.guestCount} guests)
                </p>
                {['Pending', 'Confirmed'].includes(r.status) && (
                  <button
                    onClick={() => handleCancel(r._id)}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Cancel Reservation
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

