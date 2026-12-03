const express = require('express');

const router = express.Router();

const {
    crearEnvio,
    obtenerEnvios,
    obtenerEnvioPorId,
    actualizarEnvio,
    eliminarEnvio,
    // buscarEnvios
} = require('../controllers/envios.controller');

// POST: Crear envío
router.post('/', crearEnvio);

// GET: Obtener envíos
router.get('/', obtenerEnvios);

// GET: Buscar envíos con filtros
// router.get('/buscar', buscarEnvios);

// GET: Obtener envío por ID
router.get('/:id', obtenerEnvioPorId);

// PUT: Actualizar envío por ID
router.put('/:id', actualizarEnvio);

// DELETE: Eliminar envío por ID
router.delete('/:id', eliminarEnvio);

module.exports = router;