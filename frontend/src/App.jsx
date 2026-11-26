import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import DashboardLayout from './components/layout/DashboardLayout';
import CustomerLayout from './components/layout/CustomerLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import ProfilePage from './pages/auth/ProfilePage';

// Staff / Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import FoodCategoryManagementPage from './pages/admin/FoodCategoryManagementPage';
import OrderManagementPage from './pages/admin/OrderManagementPage';
import ChefKitchenPage from './pages/chef/ChefKitchenPage';
import TableReservationPage from './pages/admin/TableReservationPage';
import BillingPaymentPage from './pages/cashier/BillingPaymentPage';
import InventoryManagementPage from './pages/admin/InventoryManagementPage';
import SupplierManagementPage from './pages/admin/SupplierManagementPage';
import CustomerManagementPage from './pages/admin/CustomerManagementPage';
import EmployeeManagementPage from './pages/admin/EmployeeManagementPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';

// Customer Website Pages
import HomePage from './pages/customer/HomePage';
import AboutPage from './pages/customer/AboutPage';
import ContactPage from './pages/customer/ContactPage';
import MenuPage from './pages/customer/MenuPage';
import FoodDetailsPage from './pages/customer/FoodDetailsPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import MyOrdersPage from './pages/customer/MyOrdersPage';
import CustomerReservationPage from './pages/customer/CustomerReservationPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <CartProvider>
          <BrowserRouter>
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
            <Routes>
              {/* Public & Customer Website */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/menu/:id" element={<FoodDetailsPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/reservations" element={<CustomerReservationPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-orders"
                  element={
                    <ProtectedRoute>
                      <MyOrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Staff / Role-Based Dashboards */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Chef', 'Waiter', 'Cashier']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['Admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['Manager', 'Admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/overview"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Chef', 'Waiter', 'Cashier']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chef/kitchen"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Chef']}>
                      <ChefKitchenPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/waiter/orders"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Waiter', 'Cashier']}>
                      <OrderManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cashier/billing"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Cashier']}>
                      <BillingPaymentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/foods"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Chef']}>
                      <FoodCategoryManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/orders"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Waiter', 'Cashier']}>
                      <OrderManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/tables"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Waiter']}>
                      <TableReservationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/billing"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Cashier']}>
                      <BillingPaymentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/inventory"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Chef']}>
                      <InventoryManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/suppliers"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager']}>
                      <SupplierManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/customers"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Waiter', 'Cashier']}>
                      <CustomerManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/employees"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager']}>
                      <EmployeeManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/reports"
                  element={
                    <ProtectedRoute allowedRoles={['Admin', 'Manager', 'Cashier']}>
                      <ReportsAnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/staff/profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

