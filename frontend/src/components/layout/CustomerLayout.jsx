import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Flame,
  ShoppingCart,
  Menu,
  X,
  UserCircle,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { getRoleHomePath } from '../../utils/format';

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Food Menu' },
    { to: '/reservations', label: 'Book Table' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact Us' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/25">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Saffron<span className="text-orange-500">Plate</span>
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-semibold transition ${
                    isActive ? 'text-orange-600' : 'text-slate-600 hover:text-orange-500'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/cart"
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-orange-300 hover:bg-orange-50/50 transition"
            >
              <ShoppingCart className="h-4.5 w-4.5 text-orange-500" />
              <span className="hidden sm:inline">Cart</span>
              {totalCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white">
                  {totalCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden md:flex items-center gap-2">
                {user.role !== 'Customer' ? (
                  <Link
                    to={getRoleHomePath(user.role)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                  >
                    <LayoutDashboard className="h-4 w-4 text-orange-400" />
                    {user.role} Portal
                  </Link>
                ) : (
                  <Link
                    to="/my-orders"
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                  >
                    My Orders
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <UserCircle className="h-4 w-4 text-orange-500" />
                  {user.name.split(' ')[0]}
                </Link>
                <button
                  onClick={handleLogout}
                  className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                  title="Logout"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-orange-50"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                {user.role !== 'Customer' ? (
                  <Link
                    to={getRoleHomePath(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-[#0f172a] px-3 py-2 text-sm font-semibold text-white"
                  >
                    Go to {user.role} Portal
                  </Link>
                ) : (
                  <Link
                    to="/my-orders"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-orange-50"
                  >
                    My Orders
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-orange-50"
                >
                  My Profile
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="block w-full text-left rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-center text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl bg-orange-500 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#0f172a] text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
                <Flame className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-white">SaffronPlate</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">
              Authentic flavours crafted fresh daily. Seamless dine-in, takeaway, delivery & table
              reservations powered by SaffronPlate RMS.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/menu" className="hover:text-orange-400">Food Menu</Link></li>
              <li><Link to="/reservations" className="hover:text-orange-400">Table Reservation</Link></li>
              <li><Link to="/about" className="hover:text-orange-400">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-orange-400">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Opening Hours</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>Mon – Fri: 11:00 AM – 11:00 PM</li>
              <li>Sat – Sun: 10:00 AM – 11:30 PM</li>
              <li>Kitchen Last Order: 10:45 PM</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Visit Us</h4>
            <p className="mt-3 text-sm text-slate-400">
              101 Saffron Tower, MG Road, Bengaluru - 560001
            </p>
            <p className="mt-1 text-sm text-orange-400">+91 80 4123 9876</p>
            <p className="mt-1 text-sm text-slate-400">hello@saffronplate.com</p>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} SaffronPlate Restaurant Management System. Final-Year MERN Internship Project.
        </div>
      </footer>
    </div>
  );
}

