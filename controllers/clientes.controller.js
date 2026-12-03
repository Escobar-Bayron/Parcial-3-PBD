const { obtenerDB } = require('../config/database');
const { ObjectId } = require('mongodb');

const esDuiValido = dui => typeof dui === 'string' && /^\d{8}-\d$/.test(dui);
const esTelefonoValido = telefono => typeof telefono === 'string' && /^\+503 \d{4}-\d{4}$/.test(telefono);

const crearCliente = async (req, res) => {
    try {
        const { dui, telefono } = req.body;

        if (!esDuiValido(dui)) {
            return res.status(400).json({
                mensaje: 'El DUI debe tener el formato 12345678-9'
            });
        }

        if (!esTelefonoValido(telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener el formato +503 7080-9091'
            });
        }

        const nuevoCliente = {
            nombre_completo: req.body.nombre_completo,
            dui,
            telefono,
            correo: req.body.correo,
            direccion: req.body.direccion,
            auditoria: [
                {
                    fecha: new Date(),
                    usuario: 'Sistema',
                    accion: 'Creación de cliente'
                }
            ]
        };

        const db = obtenerDB();
        const resultado = await db.collection('clientes')
            .insertOne(nuevoCliente);

        res.status(201).json({
            mensaje: 'Cliente creado correctamente',
            id: resultado.insertedId
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'Ya existe un cliente registrado con ese DUI.'
            });
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al crear el cliente'
        });
    }
};

const obtenerClientes = async (req, res) => {
    try {
        const db = obtenerDB();

        const clientes = await db.collection('clientes')
            .find()
            .toArray();

        res.status(200).json({
            total: clientes.length,
            clientes
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar los clientes'
        });
    }
};


const obtenerClientePorId = async (req, res) => {
    try {
        const db = obtenerDB();

        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID proporcionado no es válido'
            });
        }

        const cliente = await db.collection('clientes')
            .findOne({ _id: new ObjectId(id) });

        if (!cliente) {
            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });
        }

        res.status(200).json(cliente);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar el cliente'
        });
    }
};


const actualizarCliente = async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID proporcionado no es válido'
            });
        }

        const camposPermitidos = [
            'nombre_completo',
            'dui',
            'telefono',
            'correo',
            'direccion'
        ];

        const datosActualizados = {};

        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) {
                datosActualizados[campo] = req.body[campo];
            }
        }

        if (Object.keys(datosActualizados).length === 0) {
            return res.status(400).json({
                mensaje: 'No se proporcionaron datos para actualizar'
            });
        }

        if (datosActualizados.dui !== undefined && !esDuiValido(datosActualizados.dui)) {
            return res.status(400).json({
                mensaje: 'El DUI debe tener el formato 12345678-9'
            });
        }

        if (datosActualizados.telefono !== undefined && !esTelefonoValido(datosActualizados.telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener el formato +503 7080-9091'
            });
        }

        const db = obtenerDB();
        const resultado = await db.collection('clientes').updateOne(
            { _id: new ObjectId(id) },
            {
                $set: datosActualizados,
                $push: {
                    auditoria: {
                        fecha: new Date(),
                        usuario: 'Sistema',
                        accion: 'Actualización de cliente'
                    }
                }
            }
        );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Cliente actualizado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar el cliente'
        });
    }
};


const eliminarCliente = async (req, res) => {
    try {
        const db = obtenerDB();

        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID proporcionado no es válido'
            });
        }

        const resultado = await db.collection('clientes')
            .deleteOne({ _id: new ObjectId(id) });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Cliente eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al eliminar el cliente'
        });
    }
};


module.exports = {
    crearCliente,
    obtenerClientes,
    obtenerClientePorId,
    actualizarCliente,
    eliminarCliente
};
