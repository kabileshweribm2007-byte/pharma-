import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("lifeline.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    age INTEGER,
    bloodGroup TEXT,
    allergies TEXT,
    address TEXT,
    emergencyContact TEXT
  );

  CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    price INTEGER,
    category TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    medicines TEXT,
    status TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    doctorType TEXT,
    date TEXT,
    status TEXT
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    text TEXT,
    result TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: Add missing columns to users table if they don't exist
const tableInfo = db.prepare("PRAGMA table_info(users)").all() as any[];
const columns = tableInfo.map(c => c.name);
if (!columns.includes("age")) db.exec("ALTER TABLE users ADD COLUMN age INTEGER");
if (!columns.includes("bloodGroup")) db.exec("ALTER TABLE users ADD COLUMN bloodGroup TEXT");
if (!columns.includes("allergies")) db.exec("ALTER TABLE users ADD COLUMN allergies TEXT");
if (!columns.includes("address")) db.exec("ALTER TABLE users ADD COLUMN address TEXT");
if (!columns.includes("emergencyContact")) db.exec("ALTER TABLE users ADD COLUMN emergencyContact TEXT");

// Seed medicines if empty
const medicineCount = db.prepare("SELECT COUNT(*) as count FROM medicines").get() as { count: number };
if (medicineCount.count === 0) {
  const insertMed = db.prepare("INSERT INTO medicines (name, price, category) VALUES (?, ?, ?)");
  const meds = [
    ["Paracetamol", 20, "General"],
    ["Ibuprofen", 50, "Painkiller"],
    ["Amoxicillin", 150, "Antibiotic"],
    ["Cetirizine", 30, "Allergy"],
    ["Metformin", 100, "Diabetes"],
    ["Atorvastatin", 200, "Cholesterol"],
    ["Amlodipine", 80, "Blood Pressure"],
    ["Omeprazole", 60, "Acidity"],
    ["Azithromycin", 120, "Antibiotic"],
    ["Vitamin C", 40, "Supplement"]
  ];
  for (const med of meds) {
    insertMed.run(med[0], med[1], med[2]);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/signup", (req, res) => {
    const { name, email, password } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)").run(name, email, password);
      res.json({ success: true, message: "Signup successful", userId: info.lastInsertRowid });
    } catch (err) {
      res.status(400).json({ success: false, message: "Email already exists" });
    }
  });

  app.post("/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ? AND password = ?").get(email, password) as any;
    if (user) {
      res.json({ success: true, user: { _id: user.id, name: user.name, email: user.email, age: user.age, bloodGroup: user.bloodGroup, allergies: user.allergies, address: user.address } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  app.get("/profile/:userId", (req, res) => {
    const { userId } = req.params;
    const user = db.prepare("SELECT name, email, age, bloodGroup, allergies, address, emergencyContact FROM users WHERE id = ?").get(userId) as any;
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ success: false, message: "User not found" });
    }
  });

  app.post("/profile/update", (req, res) => {
    const { userId, age, bloodGroup, allergies, address, emergencyContact } = req.body;
    try {
      db.prepare("UPDATE users SET age = ?, bloodGroup = ?, allergies = ?, address = ?, emergencyContact = ? WHERE id = ?").run(age, bloodGroup, allergies, address, emergencyContact, userId);
      res.json({ success: true, message: "Profile updated successfully" });
    } catch (err) {
      res.status(500).json({ success: false, message: "Error updating profile" });
    }
  });

  app.get("/medicines", (req, res) => {
    const meds = db.prepare("SELECT * FROM medicines").all();
    res.json(meds);
  });

  app.post("/order", (req, res) => {
    const { userId, medicines } = req.body;
    db.prepare("INSERT INTO orders (userId, medicines, status) VALUES (?, ?, ?)").run(userId, JSON.stringify(medicines), "Pending");
    res.json({ success: true, message: "Order placed successfully" });
  });

  app.post("/appointment", (req, res) => {
    const { userId, doctorType, date } = req.body;
    db.prepare("INSERT INTO appointments (userId, doctorType, date, status) VALUES (?, ?, ?, ?)").run(userId, doctorType, date, "Confirmed");
    res.json({ success: true, message: "Appointment booked successfully" });
  });

  app.post("/report", (req, res) => {
    const { userId, text, result } = req.body;
    db.prepare("INSERT INTO reports (userId, text, result) VALUES (?, ?, ?)").run(userId, text, result);
    res.json({ success: true, message: "Report saved" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
