const express = require('express');
const orchestratorRoutes = require('./routes/orquestrador.routes');

const app = express();

// Middleware para interpretar peticiones JSON
app.use(express.json());

// Registrar rutas
app.use('/', orchestratorRoutes);

module.exports = app;
