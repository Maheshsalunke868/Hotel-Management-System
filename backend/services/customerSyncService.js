const Customer = require('../models/Customer');

/**
 * Ensures every User with role === 'Customer' has a corresponding document
 * in the `customers` collection so MongoDB Compass and customer queries stay in sync.
 */
const syncCustomerProfile = async (user) => {
  if (!user || user.role !== 'Customer') return null;

  const existing = await Customer.findOne({ user: user._id });
  if (existing) {
    existing.name = user.name;
    existing.email = user.email;
    existing.phone = user.phone || '';
    existing.address = user.address || '';
    existing.isActive = user.isActive;
    if (user.lastLogin) existing.lastLogin = user.lastLogin;
    await existing.save();
    return existing;
  }

  const count = await Customer.countDocuments();
  const code = `CUST-${101 + count}-${String(user._id).slice(-4).toUpperCase()}`;

  return Customer.create({
    user: user._id,
    customerCode: code,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    isActive: user.isActive,
    lastLogin: user.lastLogin || null,
  });
};

module.exports = { syncCustomerProfile };

