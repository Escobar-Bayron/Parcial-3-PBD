const express = require('express');

const router = express.Router();

const {
    crearRepartidor,
    obtenerRepartidores,
    obtenerRepartidorPorId,
    actualizarRepartidor,
    eliminarRepartidor
} = require('../controllers/repartidores.controller');

// POST: Crear repartidor
router.post('/', crearRepartidor);

// GET: Obtener repartidores
router.get('/', obtenerRepartidores);

// GET: Obtener repartidor por ID
router.get('/:id', obtenerRepartidorPorId);

// PUT: Editar repartidor por ID
router.put('/:id', actualizarRepartidor);

// DELETE: Eliminar repartidor por ID
router.delete('/:id', eliminarRepartidor);

module.exports = router;