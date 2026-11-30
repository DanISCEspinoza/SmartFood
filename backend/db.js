
const mysql = require('mysql2/promise');

// Cargamos las variables de entorno
require('dotenv').config();

// Creamos un grupo de conexiones a MySQL
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

// Exportamos la conexión para usarla en otros archivos
module.exports = db;