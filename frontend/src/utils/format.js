export const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const BACKEND_ORIGIN = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000').replace(/\/$/, '');

export const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop';

export const resolveImageUrl = (img) => {
  if (!img) return FALLBACK_FOOD_IMG;
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  if (img.startsWith('/uploads')) return `${BACKEND_ORIGIN}${img}`;
  return img;
};

export const getRoleHomePath = (role) => {
  switch (role) {
    case 'Admin':
      return '/admin/dashboard';
    case 'Manager':
      return '/manager/dashboard';
    case 'Chef':
      return '/chef/kitchen';
    case 'Waiter':
      return '/waiter/orders';
    case 'Cashier':
      return '/cashier/billing';
    default:
      return '/';
  }
};

