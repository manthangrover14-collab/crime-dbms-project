# 🔰 CRIMS — Crime Record & Investigation Management System

> A full-stack DBMS project built with **MySQL · Node.js (Express) · Vanilla JS**

---

## 📁 Project Structure

```
crims/
├── schema.sql          ← MySQL database schema + seed data
├── server.js           ← Express API (all SQL routes)
├── package.json        ← Node.js dependencies
├── public/
│   └── index.html      ← Single-page Police Dark Mode UI
└── README.md
```

---

## 🛠️ Setup & Run

### Step 1 — Create the Database
```bash
mysql -u root -p < schema.sql
```
This creates `crims_db`, both tables, and seeds sample data.

### Step 2 — Install Dependencies
```bash
npm install
```

### Step 3 — Configure DB Credentials
Edit `server.js` lines 20–25, or use environment variables:
```bash
export DB_HOST=localhost
export DB_USER=root
export DB_PASSWORD=your_password
export DB_NAME=crims_db
```

### Step 4 — Start the Server
```bash
npm start
# → http://localhost:3000
```

---

## 🗄️ SQL Routes Reference

| Method | Endpoint                    | SQL Operation   | Purpose                          |
|--------|-----------------------------|-----------------|----------------------------------|
| POST   | `/api/cases`                | INSERT INTO     | File a new crime report          |
| PUT    | `/api/cases/:id/status`     | UPDATE ... SET  | Change investigation status      |
| GET    | `/api/cases`                | SELECT          | View all cases (with filter)     |
| GET    | `/api/cases/most-common`    | Subquery        | Find most prevalent crime type   |
| GET    | `/api/stats`                | Aggregate SELECT| Dashboard counts by status       |
| GET    | `/api/officers`             | SELECT          | List all officers                |

---

## ⚡ Advanced Subquery (Examiner Highlight)

```sql
SELECT *
FROM   Cases
WHERE  crime_type = (
    SELECT   crime_type
    FROM     Cases
    GROUP BY crime_type
    ORDER BY COUNT(*) DESC
    LIMIT    1
)
ORDER BY date_reported DESC;
```
**How it works:** The inner query groups all cases by crime type, counts each,
sorts descending, and picks the top 1. The outer query then returns every case
matching that dominant category — without hardcoding any category name.

---

## 🎨 UI Features
- **Police Dark Mode** — deep navy/charcoal palette, IBM Plex Mono + Rajdhani fonts
- **Live Dashboard** — real-time open/ongoing/closed/total counters
- **Case Log Table** — inline status update buttons per row
- **Report Form** — category dropdown + description textarea → POST to API
- **Advanced Query Panel** — one-click subquery execution with formatted output
- **Officer Roster** — badge + rank display for all personnel
- **Toast Notifications** — success/error feedback for every action
