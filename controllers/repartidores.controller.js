const { ObjectId } = require('mongodb');
const { obtenerDB } = require('../config/database');

const esTelefonoValido = telefono => typeof telefono === 'string' && /^\+503 \d{4}-\d{4}$/.test(telefono);

const crearRepartidor = async (req, res) => {
    try {
        const {
            nombre,
            licencia,
            telefono,
            zonas_asignadas,
            activo,
            disponible
        } = req.body;

        if (!esTelefonoValido(telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener el formato +503 7080-9091'
            });
        }

        const nuevoRepartidor = {
            nombre,
            licencia,
            telefono,
            zonas_asignadas,
            activo: activo ?? true,
            disponible: disponible ?? true
        };

        const db = obtenerDB();
        const resultado = await db.collection('repartidores')
            .insertOne(nuevoRepartidor);

        res.status(201).json({
            mensaje: 'Repartidor creado correctamente',
            id: resultado.insertedId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al crear el repartidor'
        });
    }
};

const obtenerRepartidores = async (req, res) => {
    try {
        const db = obtenerDB();

        const repartidores = await db.collection('repartidores')
            .find()
            .toArray();

        res.status(200).json({
            total: repartidores.length,
            repartidores
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar los repartidores'
        });
    }
};

const obtenerRepartidorPorId = async (req, res) => {
    try {
        const db = obtenerDB();
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del repartidor no es válido'
            });
        }

        const repartidor = await db.collection('repartidores')
            .findOne({ _id: new ObjectId(id) });

        if (!repartidor) {
            return res.status(404).json({
                mensaje: 'El repartidor no existe'
            });
        }

        res.status(200).json(repartidor);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar el repartidor'
        });
    }
};

const actualizarRepartidor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del repartidor no es válido'
            });
        }

        const camposPermitidos = [
            'nombre',
            'licencia',
            'telefono',
            'zonas_asignadas',
            'activo',
            'disponible'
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

        if (datosActualizados.telefono !== undefined && !esTelefonoValido(datosActualizados.telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener el formato +503 7080-9091'
            });
        }

        const db = obtenerDB();
        const resultado = await db.collection('repartidores')
            .updateOne(
                { _id: new ObjectId(id) },
                { $set: datosActualizados }
            );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                mensaje: 'El repartidor no existe'
            });
        }

        res.status(200).json({
            mensaje: 'Repartidor actualizado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar el repartidor'
        });
    }
};

const eliminarRepartidor = async (req, res) => {
    try {
        const db = obtenerDB();
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del repartidor no es válido'
            });
        }

        const resultado = await db.collection('repartidores')
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: 'El repartidor no existe'
            });
        }

        res.status(200).json({
            mensaje: 'Repartidor eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al eliminar el repartidor'
        });
    }
};

module.exports = {
    crearRepartidor,
    obtenerRepartidores,
    obtenerRepartidorPorId,
    actualizarRepartidor,
    eliminarRepartidor
};