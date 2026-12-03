const { MongoClient } = require('mongodb');

let db;

const conectarDB = async () => {
    try {
        const cliente = new MongoClient(process.env.MONGODB_URI);

        await cliente.connect();

        db = cliente.db(process.env.DB_NAME);

        console.log('CONEXIÓN EXITOSA CON MONGODB ATLAS');
        console.log(`Base de datos: ${db.databaseName}`);

        return db;

    } catch (error) {
        console.error('ERROR AL CONECTAR CON MONGODB:');
        console.error(error.message);
        process.exit(1);
    }
};

const obtenerDB = () => {
    if (!db) {
        throw new Error('La base de datos no está conectada.');
    }

    return db;
};

module.exports = {
    conectarDB,
    obtenerDB
};
