const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'wms_user',
    password: process.env.DB_PASSWORD || 'wms_password',
    database: process.env.DB_NAME || 'wms_db',
    port: process.env.DB_PORT || 5432,
    max: 10, // max number of clients in the pool
    idleTimeoutMillis: 30000
});

// To keep compatibility with mysql2's pool.execute in index.js, 
// we will export an object that implements an `execute` method.
// This saves us from rewriting EVERY database call in the app right away.
// However, the queries themselves will still need to be updated to use $1 instead of ?.
module.exports = {
    execute: async (sql, params) => {
        const client = await pool.connect();
        try {
            // Very basic replacement of ? with $1, $2, etc. 
            // This works for simple queries where ? isn't inside quotes.
            let i = 1;
            const pgSql = sql.replace(/\?/g, () => `$${i++}`);
            const result = await client.query(pgSql, params);
            // mysql2 returns [rows, fields]. pg returns { rows, fields }.
            return [result.rows, result.fields];
        } finally {
            client.release();
        }
    },
    query: pool.query.bind(pool),
    pool: pool
};

// Test the connection
pool.connect((err, client, release) => {
    if (err) {
        console.error('Database connection failed:', err.message);
    } else {
        console.log('Connected to PostgreSQL Database!');
        release();
    }
});
