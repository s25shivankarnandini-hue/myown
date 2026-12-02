require('dotenv').config();

const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: process.env.DB_PASSWORD,
    database: 'smart_queue',
    port: 3306
});

db.connect((err) => {
    if (err) {
        console.log('MySQL connection failed:', err.message);
        return;
    }

    console.log('MySQL Connected Successfully!');
});

module.exports = db;