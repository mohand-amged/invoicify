const {
    addClientService,
    getClientsService,
  } = require('../services/client.service');
  
  const addClient = async (req, res) => {
    try {
      const newClient = await addClientService(req.params.userId, req.user.userId, req.body);
      res.status(201).json(newClient);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  };
  
  const getClients = async (req, res) => {
    try {
      const clients = await getClientsService(req.params.userId, req.user.userId);
      res.status(200).json(clients);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  };
  
  module.exports = {
    addClient,
    getClients,
  };
  