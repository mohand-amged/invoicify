const Invoice = require('../models/Invoice.model');

const calculateTotal = (items) => {
  return items.reduce((acc, item) => acc + item.price * item.quantity, 0);
};

const createInvoiceService = async (userId, clientId, items, dueDate) => {
  const total = calculateTotal(items);

  const invoice = await Invoice.create({
    user: userId,
    client: clientId,
    items,
    dueDate,
    total
  });

  return invoice;
};

const getUserInvoicesService = async (userId) => {
  return await Invoice.find({ user: userId }).populate('client');
};

const getClientInvoicesService = async (clientId, userId) => {
  return await Invoice.find({ client: clientId, user: userId });
};

module.exports = {
  createInvoiceService,
  getUserInvoicesService,
  getClientInvoicesService
};
