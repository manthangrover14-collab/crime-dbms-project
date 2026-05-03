// ============================================================
// CRIMS — Crime Record & Investigation Management System
// Backend API Server  |  Node.js + Express + MySQL2
// ============================================================

const express = require('express');
const mysql   = require('mysql2/promise');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Database Connection Pool ──────────────────────────────────
// A pool manages multiple simultaneous connections efficiently,
// preventing connection exhaustion under concurrent requests.
const db = mysql.createPool({
    host     : process.env.DB_HOST     || 'localhost',
    user     : process.env.DB_USER     || 'root',
    password : process.env.DB_PASSWORD || 'your_password',
    database : process.env.DB_NAME     || 'crims_db',
    waitForConnections : true,
    connectionLimit    : 10,
    queueLimit         : 0,
});

// Helper: verify DB connectivity at startup
async function connectDB() {
    try {
        const conn = await db.getConnection();
        console.log('✅ MySQL connection pool established → crims_db');
        conn.release();
    } catch (err) {
        console.error('❌ Database connection failed:', err.message);
        process.exit(1);
    }
}

// ============================================================
// ROUTE 1 — File Report
// METHOD : POST /api/cases
// SQL OP : INSERT INTO
// PURPOSE: Logs a new crime report into the Cases table.
//          Each new case defaults to 'Open' status.
// ============================================================
app.post('/api/cases', async (req, res) => {
    const { crime_type, description } = req.body;

    // Validate required fields before hitting the database
    if (!crime_type || !description) {
        return res.status(400).json({ error: 'crime_type and description are required.' });
    }

    // INSERT INTO creates a new row with auto-incremented ID
    // and a server-side timestamp via DEFAULT CURRENT_TIMESTAMP
    const sql = `
        INSERT INTO Cases (crime_type, description, status)
        VALUES (?, ?, 'Open')
    `;

    try {
        const [result] = await db.execute(sql, [crime_type, description]);
        res.status(201).json({
            message  : 'Case filed successfully.',
            case_id  : result.insertId,
            status   : 'Open',
        });
    } catch (err) {
        console.error('Error filing case:', err.message);
        res.status(500).json({ error: 'Failed to file case.' });
    }
});

// ============================================================
// ROUTE 2 — Update Case Status
// METHOD : PUT /api/cases/:id/status
// SQL OP : UPDATE ... SET
// PURPOSE: Changes the investigation status of a specific case
//          (e.g., Open → Ongoing → Closed). Uses a parameterized
//          WHERE clause to target only the intended record.
// ============================================================
app.put('/api/cases/:id/status', async (req, res) => {
    const { id }     = req.params;
    const { status } = req.body;

    const validStatuses = ['Open', 'Ongoing', 'Closed'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    // UPDATE modifies the matching row; affectedRows tells us
    // if any record was actually found and changed.
    const sql = `
        UPDATE Cases
        SET    status = ?
        WHERE  id     = ?
    `;

    try {
        const [result] = await db.execute(sql, [status, id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: `Case #${id} not found.` });
        }
        res.json({ message: `Case #${id} status updated to '${status}'.` });
    } catch (err) {
        console.error('Error updating status:', err.message);
        res.status(500).json({ error: 'Failed to update case status.' });
    }
});

// ============================================================
// ROUTE 3 — View All Records
// METHOD : GET /api/cases
// SQL OP : SELECT
// PURPOSE: Returns all cases, ordered newest-first.
//          Optional ?status= filter allows active-only views.
// ============================================================
app.get('/api/cases', async (req, res) => {
    const { status } = req.query;

    // Dynamically append a WHERE clause if a status filter is provided.
    // Otherwise, return every investigation in the system.
    let sql    = 'SELECT * FROM Cases';
    let params = [];

    if (status) {
        sql    += ' WHERE status = ?';
        params  = [status];
    }

    sql += ' ORDER BY date_reported DESC';

    try {
        const [rows] = await db.execute(sql, params);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching cases:', err.message);
        res.status(500).json({ error: 'Failed to retrieve cases.' });
    }
});

// ============================================================
// ROUTE 4 — Advanced Subquery: Most Common Crime Type
// METHOD : GET /api/cases/most-common
// SQL OP : Correlated Subquery + Aggregation
// PURPOSE: Finds all cases belonging to the most frequently
//          reported crime category. The inner query computes
//          the MAX of crime_type counts; the outer query
//          filters cases matching that dominant category.
// ============================================================
app.get('/api/cases/most-common', async (req, res) => {
    // Step 1 (Inner Query): GROUP BY + COUNT to tally each
    //         crime_type, then pick the category with MAX count.
    // Step 2 (Outer Query): SELECT all cases WHERE crime_type
    //         matches the result of Step 1.
    // This is a non-correlated scalar subquery — clean, efficient.
    const sql = `
        SELECT *
        FROM   Cases
        WHERE  crime_type = (
            SELECT   crime_type
            FROM     Cases
            GROUP BY crime_type
            ORDER BY COUNT(*) DESC
            LIMIT    1
        )
        ORDER BY date_reported DESC
    `;

    try {
        const [rows] = await db.execute(sql);
        res.json({
            most_common_type : rows[0]?.crime_type || 'N/A',
            total_cases      : rows.length,
            cases            : rows,
        });
    } catch (err) {
        console.error('Error running subquery:', err.message);
        res.status(500).json({ error: 'Failed to execute advanced query.' });
    }
});

// ============================================================
// ROUTE 5 — Dashboard Stats
// METHOD : GET /api/stats
// SQL OP : Aggregate SELECT with GROUP BY
// PURPOSE: Powers the status dashboard on the frontend.
//          Returns counts grouped by case status.
// ============================================================
app.get('/api/stats', async (req, res) => {
    const sql = `
        SELECT
            SUM(status = 'Open')    AS open_cases,
            SUM(status = 'Ongoing') AS ongoing_cases,
            SUM(status = 'Closed')  AS closed_cases,
            COUNT(*)                AS total_cases
        FROM Cases
    `;

    try {
        const [rows] = await db.execute(sql);
        res.json(rows[0]);
    } catch (err) {
        console.error('Error fetching stats:', err.message);
        res.status(500).json({ error: 'Failed to retrieve stats.' });
    }
});

// ============================================================
// ROUTE 6 — View All Officers
// METHOD : GET /api/officers
// SQL OP : SELECT
// PURPOSE: Returns the full officer roster.
// ============================================================
app.get('/api/officers', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM Officers ORDER BY rank');
        res.json(rows);
    } catch (err) {
        console.error('Error fetching officers:', err.message);
        res.status(500).json({ error: 'Failed to retrieve officers.' });
    }
});

// ── Serve Frontend ────────────────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start Server ──────────────────────────────────────────────
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚔 CRIMS Server running → http://localhost:${PORT}`);
    });
});
