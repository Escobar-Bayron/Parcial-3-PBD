const express = require('express');

const router = express.Router();

const {
    
    buscarEnvios,
    buscarRepartidores,
    buscarPagosRevision,
    buscarClientesMayorActividad,
    buscarRepartidoresMayorVolumen
} = require('../controllers/busquedas.controller');

// GET: Buscar envíos con filtros
router.get('/buscar', buscarEnvios);

// GET: Buscar repartidores con filtros
router.get('/repartidores', buscarRepartidores);

// GET: Buscar pagos en revisión
router.get('/pagos', buscarPagosRevision);

// GET: Buscar clientes con mayor actividad
router.get('/clientes-mas-envios', buscarClientesMayorActividad);

// GET: Buscar repartidores con mayor volumen de envíos
router.get('/repartidores-mayor-volumen', buscarRepartidoresMayorVolumen);

module.exports = router;