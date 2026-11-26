import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  ChefHat,
  Armchair,
  Receipt,
  Boxes,
  Truck,
  Users,
  UserCheck,
  BarChart3,
  UserCircle,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Flame,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const ROLE_MENU = {
  Admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Food & Categories', to: '/staff/foods', icon: UtensilsCrossed },
    { label: 'Orders & POS', to: '/staff/orders', icon: ShoppingBag },
    { label: 'Kitchen Display', to: '/chef/kitchen', icon: ChefHat },
    { label: 'Tables & Reservations', to: '/staff/tables', icon: Armchair },
    { label: 'Billing & Payments', to: '/staff/billing', icon: Receipt },
    { label: 'Inventory & Recipes', to: '/staff/inventory', icon: Boxes },
    { label: 'Suppliers & Purchases', to: '/staff/suppliers', icon: Truck },
    { label: 'Customers', to: '/staff/customers', icon: Users },
    { label: 'Employees & Attendance', to: '/staff/employees', icon: UserCheck },
    { label: 'Reports & Analytics', to: '/staff/reports', icon: BarChart3 },
    { label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
  Manager: [
    { label: 'Dashboard', to: '/manager/dashboard', icon: LayoutDashboard },
    { label: 'Food & Categories', to: '/staff/foods', icon: UtensilsCrossed },
    { label: 'Orders & POS', to: '/staff/orders', icon: ShoppingBag },
    { label: 'Kitchen Display', to: '/chef/kitchen', icon: ChefHat },
    { label: 'Tables & Reservations', to: '/staff/tables', icon: Armchair },
    { label: 'Billing & Payments', to: '/staff/billing', icon: Receipt },
    { label: 'Inventory & Recipes', to: '/staff/inventory', icon: Boxes },
    { label: 'Suppliers & Purchases', to: '/staff/suppliers', icon: Truck },
    { label: 'Customers', to: '/staff/customers', icon: Users },
    { label: 'Employees & Attendance', to: '/staff/employees', icon: UserCheck },
    { label: 'Reports & Analytics', to: '/staff/reports', icon: BarChart3 },
    { label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
  Chef: [
    { label: 'Kitchen Display', to: '/chef/kitchen', icon: ChefHat },
    { label: 'Menu Availability', to: '/staff/foods', icon: UtensilsCrossed },
    { label: 'Inventory & Recipes', to: '/staff/inventory', icon: Boxes },
    { label: 'Overview', to: '/staff/overview', icon: LayoutDashboard },
    { label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
  Waiter: [
    { label: 'Orders & POS', to: '/waiter/orders', icon: ShoppingBag },
    { label: 'Tables & Reservations', to: '/staff/tables', icon: Armchair },
    { label: 'Customers', to: '/staff/customers', icon: Users },
    { label: 'Overview', to: '/staff/overview', icon: LayoutDashboard },
    { label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
  Cashier: [
    { label: 'Billing & Payments', to: '/cashier/billing', icon: Receipt },
    { label: 'Orders & POS', to: '/staff/orders', icon: ShoppingBag },
    { label: 'Customers', to: '/staff/customers', icon: Users },
    { label: 'Reports & Analytics', to: '/staff/reports', icon: BarChart3 },
    { label: 'Overview', to: '/staff/overview', icon: LayoutDashboard },
    { label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = ROLE_MENU[user?.role] || [];

  useEffect(() => {
    if (!socket || !user) return;

    const handleNewOrder = (order) => {
      if (['Admin', 'Manager', 'Chef', 'Waiter'].includes(user.role)) {
        toast.success(`New Order ${order.orderNumber} (${order.orderType})`);
      }
    };

    const handleLowStock = (alerts) => {
      if (['Admin', 'Manager', 'Chef'].includes(user.role) && alerts?.length > 0) {
        toast.error(`Low stock alert: ${alerts.map((a) => a.name).join(', ')}`);
      }
    };

    socket.on('order:created', handleNewOrder);
    socket.on('inventory:lowStock', handleLowStock);

    return () => {
      socket.off('order:created', handleNewOrder);
      socket.off('inventory:lowStock', handleLowStock);
    };
  }, [socket, user]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-68 flex-col bg-[#0f172a] text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/30">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-white">
                SaffronPlate
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-widest text-orange-400">
                RMS Portal
              </span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/80">
          <div className="rounded-xl bg-slate-800/70 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <span className="mt-1 inline-block rounded-md bg-orange-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-orange-400">
              {user?.role}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <ExternalLink className="h-4.5 w-4.5" />
            <span>Customer Website</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* White Main Content Surface */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-sm font-bold text-slate-800 sm:text-base">
                SaffronPlate Restaurant Operations
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Logged in as {user?.name} ({user?.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/staff/profile"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <UserCircle className="h-4 w-4 text-orange-500" />
              Profile
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-white/60">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

