const express = require('express');

const router = express.Router();

const {
    crearCliente,
    obtenerClientes,
    obtenerClientePorId,
    actualizarCliente,
    eliminarCliente
} = require('../controllers/clientes.controller');

// POST: Crear cliente
router.post('/', crearCliente);

// GET: Obtener clientes
router.get('/', obtenerClientes);

// GET: Obtener cliente por ID
router.get('/:id', obtenerClientePorId);

// PUT: Actualizar cliente por ID
router.put('/:id', actualizarCliente);

// DELETE: Eliminar cliente por ID
router.delete('/:id', eliminarCliente);

module.exports = router;
