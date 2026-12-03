require('dotenv').config();

const express = require('express');
const path = require('path');
const { conectarDB } = require('./config/database');
const clientesRoutes = require('./routes/clientes.routes');
const enviosRoutes = require('./routes/envios.routes');
const repartidoresRoutes = require('./routes/repartidores.routes');
const busquedasRoutes = require('./routes/busquedas.routes');


const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/clientes', clientesRoutes);
app.use('/api/envios', enviosRoutes);
app.use('/api/repartidores', repartidoresRoutes);
app.use('/api/busquedas', busquedasRoutes);


const iniciarServidor = async () => {
    try {
        await conectarDB();

        const PORT = process.env.PORT || 3000;

        app.listen(process.env.PORT || 3000, "0.0.0.0", () => {
            console.log(`SERVIDOR ACTIVO EN http://localhost:${process.env.PORT || 3000}`);
        });

    } catch (error) {
        console.error('ERROR AL INICIAR EL SERVIDOR:');
        console.error(error.message);
        process.exit(1);
    }
};

iniciarServidor();