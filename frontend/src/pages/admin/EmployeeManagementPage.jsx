import { useEffect, useState } from 'react';
import { Plus, UserCheck, CalendarCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils/format';

export default function EmployeeManagementPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Waiter',
    phone: '',
    department: 'Service',
    designation: 'Steward',
    salary: 25000,
    shift: 'Full-Day (10:00-22:00)',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [eRes, aRes] = await Promise.all([
        api.get('/employees'),
        api.get('/employees/attendance', { params: { date: attDate } }),
      ]);
      setEmployees(eRes.data.data || []);
      setAttendance(aRes.data.data || []);
    } catch {
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [attDate]);

  const openModal = (emp = null) => {
    setEditing(emp);
    if (emp) {
      setForm({
        name: emp.user?.name || '',
        email: emp.user?.email || '',
        password: '',
        role: emp.user?.role || 'Waiter',
        phone: emp.user?.phone || '',
        department: emp.department,
        designation: emp.designation,
        salary: emp.salary,
        shift: emp.shift,
      });
    } else {
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'Waiter',
        phone: '',
        department: 'Service',
        designation: 'Steward',
        salary: 25000,
        shift: 'Full-Day (10:00-22:00)',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/employees/${editing._id}`, form);
        toast.success('Employee updated');
      } else {
        await api.post('/employees', form);
        toast.success('Employee account & profile created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/employees/${id}`);
      toast.success('Employee deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const markStatus = async (employeeId, status) => {
    try {
      await api.post('/employees/attendance', {
        employeeId,
        date: attDate,
        status,
        checkIn: status === 'Present' ? '09:55' : '',
      });
      toast.success(`Attendance marked: ${status}`);
      loadData();
    } catch {
      toast.error('Failed to mark attendance');
    }
  };

  if (loading) return <LoadingSpinner text="Loading staff & attendance..." />;

  const attMap = new Map(attendance.map((a) => [String(a.employee?._id || a.employee), a]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Employee & Attendance Management</h1>
          <p className="text-sm text-slate-500">
            Onboard staff with role-based credentials, manage shifts, and track daily attendance.
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('employees')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'employees' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="h-4 w-4" /> Staff Directory ({employees.length})
        </button>
        <button
          onClick={() => setTab('attendance')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'attendance' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CalendarCheck className="h-4 w-4" /> Daily Attendance
        </button>
      </div>

      {tab === 'employees' ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role / Dept</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{emp.employeeCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{emp.user?.name}</p>
                    <p className="text-xs text-slate-500">
                      {emp.user?.email} • {emp.user?.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-orange-600">{emp.user?.role}</span>
                    <p className="text-xs text-slate-500">
                      {emp.department} • {emp.designation}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{emp.shift}</td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(emp.salary)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={emp.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => openModal(emp)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    {user?.role === 'Admin' && (
                      <button
                        onClick={() => handleDelete(emp._id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <label className="text-xs font-bold uppercase text-slate-600">Attendance Date:</label>
            <input
              type="date"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Recorded Status</th>
                  <th className="px-4 py-3 text-right">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => {
                  const rec = attMap.get(String(emp._id));
                  return (
                    <tr key={emp._id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{emp.user?.name}</p>
                        <p className="text-xs text-slate-500">
                          {emp.employeeCode} • {emp.user?.role}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{emp.department}</td>
                      <td className="px-4 py-3">
                        {rec ? <StatusBadge status={rec.status} /> : <span className="text-xs text-slate-400">Not marked</span>}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {['Present', 'Late', 'Half-Day', 'Absent', 'Leave'].map((st) => (
                          <button
                            key={st}
                            onClick={() => markStatus(emp._id, st)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                              rec?.status === st
                                ? 'bg-orange-500 text-white border-orange-500'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Employee' : 'Add New Employee'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              disabled={Boolean(editing)}
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          {!editing && (
            <input
              type="password"
              required
              minLength={6}
              placeholder="Login Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {['Admin', 'Manager', 'Chef', 'Waiter', 'Cashier'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {['Management', 'Kitchen', 'Service', 'Billing', 'Operations'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Designation"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Monthly Salary (₹)"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={form.shift}
              onChange={(e) => setForm({ ...form, shift: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="Morning (08:00-16:00)">Morning (08:00-16:00)</option>
              <option value="Evening (15:00-23:00)">Evening (15:00-23:00)</option>
              <option value="Full-Day (10:00-22:00)">Full-Day (10:00-22:00)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white">
              Save Employee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

