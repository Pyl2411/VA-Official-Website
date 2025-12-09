// server.js
const express = require('express');
const mysql = require('mysql2');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --------------------
// 🧩 MySQL Database Connection
// --------------------
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vickhardth_automation'
});

// Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error('❌ MySQL Connection Failed:', err.message);
    console.log('💡 Please check your MySQL installation and database configuration');
    process.exit(1);
  }
  console.log('✅ Connected to MySQL Database');
  
  // Create tables if they don't exist
  createTables();
});

// Function to create required tables
function createTables() {
  // Users table for authentication
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      company VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  
  // Messages table for contact form
  const createMessagesTable = `
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      subject VARCHAR(500) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  
  db.query(createUsersTable, (err) => {
    if (err) {
      console.error('❌ Error creating users table:', err.message);
    } else {
      console.log('✅ Users table ready');
    }
  });
  
  db.query(createMessagesTable, (err) => {
    if (err) {
      console.error('❌ Error creating messages table:', err.message);
    } else {
      console.log('✅ Messages table ready');
    }
  });
}

// --------------------
// 🔐 AUTHENTICATION ROUTES
// --------------------

// User Registration
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, company } = req.body;

  // Validation
  if (!name || !email || !password || !company) {
    return res.status(400).json({
      success: false,
      error: 'All fields are required'
    });
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid email address'
    });
  }

  // Check if user already exists
  const checkUserQuery = 'SELECT id FROM users WHERE email = ?';
  db.query(checkUserQuery, [email], (err, results) => {
    if (err) {
      console.error('❌ Database error:', err.message);
      return res.status(500).json({
        success: false,
        error: 'Database error'
      });
    }

    if (results.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'User already exists with this email'
      });
    }

    // Insert new user
    const insertUserQuery = 'INSERT INTO users (name, email, password, company) VALUES (?, ?, ?, ?)';
    db.query(insertUserQuery, [name, email, password, company], (err, result) => {
      if (err) {
        console.error('❌ Error creating user:', err.message);
        return res.status(500).json({
          success: false,
          error: 'Error creating user account'
        });
      }

      console.log('👤 New user registered:', { name, email, company });

      res.json({
        success: true,
        message: 'Registration successful! You can now login.',
        user: {
          id: result.insertId,
          name: name,
          email: email,
          company: company
        }
      });
    });
  });
});

// User Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  // Validation
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Email and password are required'
    });
  }

  // Find user in database
  const findUserQuery = 'SELECT * FROM users WHERE email = ? AND password = ?';
  db.query(findUserQuery, [email, password], (err, results) => {
    if (err) {
      console.error('❌ Database error:', err.message);
      return res.status(500).json({
        success: false,
        error: 'Database error'
      });
    }

    if (results.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    const user = results[0];
    console.log('🔐 User logged in:', { name: user.name, email: user.email });

    res.json({
      success: true,
      message: 'Login successful!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        company: user.company
      }
    });
  });
});

// --------------------
// 📩 CONTACT FORM ROUTE
// --------------------
app.post('/api/send-message', (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ 
      success: false,
      error: 'All fields are required.' 
    });
  }

  const sql = 'INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)';
  db.query(sql, [name, email, subject, message], (err, result) => {
    if (err) {
      console.error('❌ Error saving message:', err.message);
      return res.status(500).json({ 
        success: false,
        error: 'Database error while saving message.' 
      });
    }
    
    console.log('📧 New contact message:', { name, email, subject });
    
    res.status(200).json({ 
      success: true, 
      message: 'Message saved successfully! We will get back to you soon.' 
    });
  });
});

// --------------------
// 📊 ADMIN ROUTES (Optional - for viewing data)
// --------------------

// Get all users
app.get('/api/admin/users', (req, res) => {
  const query = 'SELECT id, name, email, company, created_at FROM users ORDER BY created_at DESC';
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ users: results });
  });
});

// Get all messages
app.get('/api/admin/messages', (req, res) => {
  const query = 'SELECT * FROM messages ORDER BY created_at DESC';
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ messages: results });
  });
});

// --------------------
// 🌐 SERVE PAGES
// --------------------
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    database: 'Connected',
    timestamp: new Date().toISOString()
  });
});

// All other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --------------------
// 🚀 START SERVER
// --------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 Contact forms will be saved to MySQL`);
  console.log(`🔐 User registrations will be saved to MySQL`);
  console.log(`💾 Database: ${process.env.DB_NAME || 'vickhardth_automation'}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  db.end();
  process.exit(0);
});