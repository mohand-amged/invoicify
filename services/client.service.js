const Client = require('../models/client.model');

const addClientService = async (userId, requesterId, body) => {
  if (userId !== requesterId) {
    throw new Error("Not authorized to add client to another user");
  }

  const { fullName, email, company, phone, address } = body;

  const newClient = await Client.create({
    user: userId,
    fullName,
    email,
    company,
    phone,
    address
  });

  return newClient;
};

const getClientsService = async (userId, requesterId) => {
  if (userId !== requesterId) {
    throw new Error("Not authorized to access these clients");
  }

  const clients = await Client.find({ user: userId });
  return clients;
};



module.exports = {
  addClientService,
  getClientsService,
};
