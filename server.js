require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 8080;

app.listen(PORT, error => {
    if (error) {
        console.error('Error al iniciar el servidor:', error);
        process.exitCode = 1;
        return;
    }

    console.log(`Servidor en http://localhost:${PORT}`);
});
