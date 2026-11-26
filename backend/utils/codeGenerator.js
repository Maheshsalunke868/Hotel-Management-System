const crypto = require('crypto');

const generateCode = (prefix) => {
  const now = new Date();
  const yymmdd =
    String(now.getFullYear()).slice(-2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${yymmdd}-${randomPart}`;
};

module.exports = {
  generateOrderNumber: () => generateCode('ORD'),
  generateInvoiceNumber: () => generateCode('INV'),
  generateReservationCode: () => generateCode('RES'),
  generatePurchaseNumber: () => generateCode('PUR'),
  generateEmployeeCode: (seq = Math.floor(100 + Math.random() * 900)) => `EMP-${seq}`,
};

