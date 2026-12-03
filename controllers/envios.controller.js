const { ObjectId } = require('mongodb');
const { obtenerDB } = require('../config/database');

const esMontoValido = valor =>
    (typeof valor === 'number' || typeof valor === 'string') &&
    String(valor).trim() !== '' &&
    Number.isFinite(Number(valor)) &&
    Number(valor) >= 0.01;

const crearEnvio = async (req, res) => {
    try {
        const {
            id_cliente,
            codigo_rastreo,
            fecha_envio,
            direccion_destino,
            peso,
            costo,
            id_repartidor,
            id_ruta
        } = req.body;

        const pesoNumerico = Number(peso);
        const costoNumerico = Number(costo);

        if (!esMontoValido(peso)) {
            return res.status(400).json({
                mensaje: 'El peso debe ser un número mayor o igual a 0.01'
            });
        }

        if (!esMontoValido(costo)) {
            return res.status(400).json({
                mensaje: 'El costo debe ser un número mayor o igual a 0.01'
            });
        }

        if (!ObjectId.isValid(id_cliente)) {
            return res.status(400).json({
                mensaje: 'El ID del cliente no es válido'
            });
        }

        const db = obtenerDB();
        const cliente = await db.collection('clientes')
            .findOne({ _id: new ObjectId(id_cliente) });

        if (!cliente) {
            return res.status(404).json({
                mensaje: 'El cliente no existe'
            });
        }

        const nuevoEnvio = {
            id_cliente: new ObjectId(id_cliente),
            codigo_rastreo,
            fecha_envio: fecha_envio ? new Date(fecha_envio) : new Date(),
            direccion_destino,
            peso: pesoNumerico,
            costo: costoNumerico,
            estado: 'pendiente',
            id_repartidor: null,
            id_ruta: null,
            historial_estados: [
                {
                    fecha: new Date(),
                    ubicacion: 'Centro de recepción',
                    comentario: 'Envío registrado correctamente'
                }
            ]
        };

        const resultado = await db.collection('envios')
            .insertOne(nuevoEnvio);

        res.status(201).json({
            mensaje: 'Envío creado correctamente',
            id: resultado.insertedId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al crear el envío'
        });
    }
};


const obtenerEnvios = async (req, res) => {
    try {
        const db = obtenerDB();

        const envios = await db.collection('envios')
            .find()
            .toArray();

        res.status(200).json({
            total: envios.length,
            envios
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar los envíos'
        });
    }
};

const obtenerEnvioPorId = async (req, res) => {
    try {
        const db = obtenerDB();
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del envío no es válido'
            });
        }

        const envio = await db.collection('envios')
            .findOne({ _id: new ObjectId(id) });

        if (!envio) {
            return res.status(404).json({
                mensaje: 'El envío no existe'
            });
        }

        res.status(200).json(envio);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar el envío'
        });
    }
};

const actualizarEnvio = async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del envío no es válido'
            });
        }

        const camposPermitidos = [
            'direccion_destino',
            'peso',
            'costo',
            'estado',
            'id_repartidor',
            'id_ruta'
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

        if (datosActualizados.peso !== undefined) {
            if (!esMontoValido(datosActualizados.peso)) {
                return res.status(400).json({
                    mensaje: 'El peso debe ser un número mayor o igual a 0.01'
                });
            }
            datosActualizados.peso = Number(datosActualizados.peso);
        }

        if (datosActualizados.costo !== undefined) {
            if (!esMontoValido(datosActualizados.costo)) {
                return res.status(400).json({
                    mensaje: 'El costo debe ser un número mayor o igual a 0.01'
                });
            }
            datosActualizados.costo = Number(datosActualizados.costo);
        }

        const db = obtenerDB();
        const envio = await db.collection('envios').findOne({
            _id: new ObjectId(id)
        });

        if (!envio) {
            return res.status(404).json({
                mensaje: 'El envío no existe'
            });
        }

        const actualizacion = {
            $set: datosActualizados
        };

        if (
            datosActualizados.estado !== undefined &&
            datosActualizados.estado !== envio.estado
        ) {
            actualizacion.$push = {
                historial_estados: {
                    fecha: new Date(),
                    ubicacion: 'Actualización administrativa',
                    comentario: `Estado actualizado de ${envio.estado} a ${datosActualizados.estado}`
                }
            };
        }

        await db.collection('envios').updateOne(
            { _id: new ObjectId(id) },
            actualizacion
        );

        res.status(200).json({
            mensaje: 'Envío actualizado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar el envío'
        });
    }
};

const eliminarEnvio = async (req, res) => {
    try {
        const db = obtenerDB();
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'El ID del envío no es válido'
            });
        }

        const resultado = await db.collection('envios').deleteOne({
            _id: new ObjectId(id)
        });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: 'El envío no existe'
            });
        }

        res.status(200).json({
            mensaje: 'Envío eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al eliminar el envío'
        });
    }
};

// const buscarEnvios = async (req, res) => {
//     try {
//         const db = obtenerDB();

//         const {
//             estado,
//             departamento,
//             costoMin,
//             costoMax
//         } = req.query;

//         const filtros = {};

//         // Filtrar por estado
//         if (estado) {
//             const estadosPermitidos = ['pendiente', 'en ruta'];

//             if (!estadosPermitidos.includes(estado)) {
//                 return res.status(400).json({
//                     mensaje: 'El estado debe ser pendiente o en ruta'
//                 });
//             }

//             filtros.estado = estado;
//         }

//         // Filtrar por departamento
//         if (departamento) {
//             filtros['direccion_destino.departamento'] = departamento;
//         }

//         // Filtrar por costo mínimo
//         if (costoMin !== undefined) {
//             const minimo = Number(costoMin);

//             if (!Number.isFinite(minimo) || minimo < 0) {
//                 return res.status(400).json({
//                     mensaje: 'El costo mínimo no es válido'
//                 });
//             }

//             filtros.costo = { $gte: minimo };
//         }

//         // Filtrar por costo máximo
//         if (costoMax !== undefined) {
//             const maximo = Number(costoMax);

//             if (!Number.isFinite(maximo) || maximo < 0) {
//                 return res.status(400).json({
//                     mensaje: 'El costo máximo no es válido'
//                 });
//             }

//             filtros.costo = {
//                 ...filtros.costo,
//                 $lte: maximo
//             };
//         }

//         // Comprobar que el costo mínimo no supere al máximo
//         if (
//             filtros.costo?.$gte !== undefined &&
//             filtros.costo?.$lte !== undefined &&
//             filtros.costo.$gte > filtros.costo.$lte
//         ) {
//             return res.status(400).json({
//                 mensaje: 'El costo mínimo no puede superar al máximo'
//             });
//         }

//         const envios = await db.collection('envios')
//             .find(filtros)
//             .toArray();

//         res.status(200).json({
//             total: envios.length,
//             filtrosAplicados: filtros,
//             envios
//         });

//     } catch (error) {
//         console.error(error);

//         res.status(500).json({
//             mensaje: 'Error al buscar los envíos'
//         });
//     }
// };

module.exports = {
    crearEnvio,
    obtenerEnvios,
    obtenerEnvioPorId,
    actualizarEnvio,
    eliminarEnvio,
    // buscarEnvios
};
