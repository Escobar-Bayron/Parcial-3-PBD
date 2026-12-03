const { obtenerDB } = require('../config/database');
const { ObjectId } = require('mongodb');

const buscarEnvios = async (req, res) => {
    try {
        const db = obtenerDB();

        const {
            estado,
            departamento,
            costoMin,
            costoMax
        } = req.query;

        const filtros = {};

        // Filtrar por estado
        if (estado) {
            const estadosPermitidos = ['pendiente', 'en ruta'];

            if (!estadosPermitidos.includes(estado)) {
                return res.status(400).json({
                    mensaje: 'El estado debe ser pendiente o en ruta'
                });
            }

            filtros.estado = estado;
        }

        // Filtrar por departamento
        if (departamento) {
            filtros['direccion_destino.departamento'] = departamento;
        }

        // Filtrar por costo mínimo
        if (costoMin !== undefined) {
            const minimo = Number(costoMin);

            if (!Number.isFinite(minimo) || minimo < 0) {
                return res.status(400).json({
                    mensaje: 'El costo mínimo no es válido'
                });
            }

            filtros.costo = { $gte: minimo };
        }

        // Filtrar por costo máximo
        if (costoMax !== undefined) {
            const maximo = Number(costoMax);

            if (!Number.isFinite(maximo) || maximo < 0) {
                return res.status(400).json({
                    mensaje: 'El costo máximo no es válido'
                });
            }

            filtros.costo = {
                ...filtros.costo,
                $lte: maximo
            };
        }

        // Comprobar que el costo mínimo no supere al máximo
        if (
            filtros.costo?.$gte !== undefined &&
            filtros.costo?.$lte !== undefined &&
            filtros.costo.$gte > filtros.costo.$lte
        ) {
            return res.status(400).json({
                mensaje: 'El costo mínimo no puede superar al máximo'
            });
        }

        const envios = await db.collection('envios')
            .find(filtros)
            .toArray();

        res.status(200).json({
            total: envios.length,
            filtrosAplicados: filtros,
            envios
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al buscar los envíos'
        });
    }
};

const buscarRepartidores = async (req, res) => {
    try {
        const db = obtenerDB();

        const {
            departamento,
            municipio
        } = req.query;

        // Solo repartidores activos y disponibles
        const filtros = {
            activo: true,
            disponible: true
        };

        // Construir el filtro de zonas asignadas
        if (departamento || municipio) {
            const zona = {};

            if (departamento) {
                zona.departamento = departamento;
            }

            if (municipio) {
                zona.municipios = municipio;
            }

            filtros.zonas_asignadas = {
                $elemMatch: zona
            };
        }

        const repartidores = await db.collection('repartidores')
            .find(filtros)
            .toArray();

        res.status(200).json({
            total: repartidores.length,
            filtrosAplicados: filtros,
            repartidores
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al buscar repartidores'
        });
    }
};

const buscarPagosRevision = async (req, res) => {
    try {
        const db = obtenerDB();

        const {
            estado,
            metodo_pago,
            montoMin,
            montoMax
        } = req.query;

        const filtros = {
            estado: { $in: ['pendiente', 'fallido'] }
        };

        // Filtrar por estado
        if (estado) {
            const estadosPermitidos = ['pendiente', 'fallido'];

            if (!estadosPermitidos.includes(estado)) {
                return res.status(400).json({
                    mensaje: 'El estado debe ser pendiente o fallido'
                });
            }

            filtros.estado = estado;
        }

        // Filtrar por método de pago
        if (metodo_pago) {
            const metodosPermitidos = [
                'tarjeta',
                'efectivo',
                'contra entrega'
            ];

            if (!metodosPermitidos.includes(metodo_pago)) {
                return res.status(400).json({
                    mensaje: 'El método de pago no es válido'
                });
            }

            filtros.metodo_pago = metodo_pago;
        }

        // Filtrar por monto mínimo
        if (montoMin !== undefined) {
            const minimo = Number(montoMin);

            if (!Number.isFinite(minimo) || minimo < 0) {
                return res.status(400).json({
                    mensaje: 'El monto mínimo no es válido'
                });
            }

            filtros.monto = { $gte: minimo };
        }

        // Filtrar por monto máximo
        if (montoMax !== undefined) {
            const maximo = Number(montoMax);

            if (!Number.isFinite(maximo) || maximo < 0) {
                return res.status(400).json({
                    mensaje: 'El monto máximo no es válido'
                });
            }

            filtros.monto = {
                ...filtros.monto,
                $lte: maximo
            };
        }

        // Validar el rango de montos
        if (
            filtros.monto?.$gte !== undefined &&
            filtros.monto?.$lte !== undefined &&
            filtros.monto.$gte > filtros.monto.$lte
        ) {
            return res.status(400).json({
                mensaje: 'El monto mínimo no puede superar al máximo'
            });
        }

        const pagos = await db.collection('pagos')
            .find(filtros)
            .toArray();

        res.status(200).json({
            total: pagos.length,
            filtrosAplicados: filtros,
            pagos
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al buscar los pagos'
        });
    }
};


const buscarClientesMayorActividad = async (req, res) => {
    try {
        const db = obtenerDB();

        const resultados = await db.collection('envios').aggregate([
            {
                $group: {
                    _id: '$id_cliente',
                    totalEnvios: { $sum: 1 },
                    costoAcumulado: { $sum: '$costo' }
                }
            },
            {
                $lookup: {
                    from: 'clientes',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'cliente'
                }
            },
            {
                $unwind: '$cliente'
            },
            {
                $project: {
                    _id: 0,
                    id_cliente: '$cliente._id',
                    nombre_completo: '$cliente.nombre_completo',
                    dui: '$cliente.dui',
                    telefono: '$cliente.telefono',
                    correo: '$cliente.correo',
                    totalEnvios: 1,
                    costoAcumulado: 1
                }
            },
            {
                $sort: {
                    totalEnvios: -1,
                    costoAcumulado: -1
                }
            }
        ]).toArray();

        res.status(200).json({
            total: resultados.length,
            clientes: resultados
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al buscar los clientes con mayor actividad'
        });
    }
};

const buscarRepartidoresMayorVolumen = async (req, res) => {
    try {
        const db = obtenerDB();

        const { minEntregas } = req.query;

        const minimo = minEntregas === undefined
            ? 1
            : Number(minEntregas);

        if (!Number.isInteger(minimo) || minimo < 1) {
            return res.status(400).json({
                mensaje: 'La cantidad mínima de entregas debe ser un entero mayor o igual a 1'
            });
        }

        const resultados = await db.collection('envios').aggregate([
            {
                $match: {
                    estado: 'entregado',
                    id_repartidor: { $ne: null }
                }
            },
            {
                $group: {
                    _id: '$id_repartidor',
                    totalEntregas: { $sum: 1 }
                }
            },
            {
                $match: {
                    totalEntregas: { $gte: minimo }
                }
            },
            {
                $lookup: {
                    from: 'repartidores',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'repartidor'
                }
            },
            {
                $unwind: '$repartidor'
            },
            {
                $project: {
                    _id: 0,
                    id_repartidor: '$repartidor._id',
                    nombre: '$repartidor.nombre',
                    telefono: '$repartidor.telefono',
                    totalEntregas: 1
                }
            },
            {
                $sort: {
                    totalEntregas: -1
                }
            }
        ]).toArray();

        res.status(200).json({
            total: resultados.length,
            minimoEntregas: minimo,
            repartidores: resultados
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al buscar los repartidores con mayor volumen de entregas'
        });
    }
};


module.exports = {
    buscarEnvios,
    buscarRepartidores,
    buscarPagosRevision,
    buscarClientesMayorActividad,
    buscarRepartidoresMayorVolumen
};