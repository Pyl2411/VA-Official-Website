// server.js - CLEAN WORKING VERSION
const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const mysql = require('mysql2');
const cors = require('cors');

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --------------------
// 🧩 MySQL Connection - SINGLE CORRECT VERSION
// --------------------
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Root@123', // Use empty string if no password
  database: process.env.DB_NAME || 'vickhardth_automation',
  connectTimeout: 10000
});

let isMySQLConnected = false;

// Connect to the database
db.connect((err) => {
  if (err) {
    console.error('❌ MySQL Connection Failed:', err.message);
    console.log('💡 Using In-Memory storage');
    isMySQLConnected = false;
  } else {
    console.log('✅ Connected to MySQL Database');
    isMySQLConnected = true;
    
    // Test the connection with a simple query
    db.query('SELECT 1 + 1 AS solution', (err, results) => {
      if (err) {
        console.error('❌ MySQL Test Query Failed:', err.message);
        isMySQLConnected = false;
      } else {
        console.log('✅ MySQL Test Query Successful - Connection is working');
        isMySQLConnected = true;
        
        // Create tables
        createTables();
      }
    });
  }
});

function createTables() {
  const messagesTable = `
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      subject VARCHAR(500) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  
  const usersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      company VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  
  db.query(messagesTable, (err) => {
    if (err) {
      console.error('❌ Error creating messages table:', err.message);
    } else {
      console.log('✅ Messages table ready');
    }
  });
  
  db.query(usersTable, (err) => {
    if (err) {
      console.error('❌ Error creating users table:', err.message);
    } else {
      console.log('✅ Users table ready');
    }
  });
}

// SIMPLE connection check
function checkDBConnection() {
  return isMySQLConnected;
}

// In-memory storage as fallback
const memoryStorage = {
  users: [],
  messages: []
};

// ========== AUTH ROUTES ==========

// REGISTER - DEBUGGING VERSION
app.post('/api/auth/register', (req, res) => {
  try {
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

    console.log('🔍 Registration attempt for:', email);
    console.log('💾 MySQL Connection Status:', checkDBConnection() ? 'CONNECTED' : 'DISCONNECTED');

    // If MySQL is connected
    if (checkDBConnection()) {
      console.log('🚀 Using MySQL for registration...');
      
      // Check if user exists
      const checkQuery = 'SELECT id FROM users WHERE email = ?';
      db.query(checkQuery, [email], (err, results) => {
        if (err) {
          console.error('❌ Database SELECT error:', err.message);
          console.log('💡 Falling back to memory storage');
          // Fallback to memory storage
          useMemoryStorage();
          return;
        }

        if (results.length > 0) {
          return res.status(400).json({
            success: false,
            error: 'User already exists with this email'
          });
        }

        // Create user in MySQL
        const insertQuery = 'INSERT INTO users (name, email, password, company) VALUES (?, ?, ?, ?)';
        db.query(insertQuery, [name, email, password, company], (err, result) => {
          if (err) {
            console.error('❌ Database INSERT error:', err.message);
            console.log('💡 Falling back to memory storage');
            // Fallback to memory storage
            useMemoryStorage();
            return;
          }

          console.log('✅ User registered in MySQL. Insert ID:', result.insertId);
          console.log('✅ Registration SUCCESSFUL in MySQL');
          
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

    } else {
      console.log('💾 Using Memory storage (MySQL not connected)');
      useMemoryStorage();
    }

    // Memory storage function
    function useMemoryStorage() {
      const existingUser = memoryStorage.users.find(user => user.email === email);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'User already exists with this email'
        });
      }

      const newUser = {
        id: memoryStorage.users.length + 1,
        name,
        email,
        password,
        company,
        createdAt: new Date()
      };

      memoryStorage.users.push(newUser);
      console.log('✅ User registered in memory:', email);

      res.json({
        success: true,
        message: 'Registration successful! You can now login.',
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          company: newUser.company
        }
      });
    }

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// LOGIN
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    console.log('🔍 Login attempt for:', email);
    console.log('💾 MySQL Connection Status:', checkDBConnection() ? 'CONNECTED' : 'DISCONNECTED');

    // If MySQL is connected
    if (checkDBConnection()) {
      console.log('🚀 Using MySQL for login...');
      db.query(
        'SELECT * FROM users WHERE email = ? AND password = ?',
        [email, password],
        (err, results) => {
          if (err) {
            console.error('❌ Database error:', err.message);
            console.log('💡 Falling back to memory storage');
            // Fallback to memory storage
            useMemoryStorage();
            return;
          }

          if (results.length === 0) {
            return res.status(401).json({
              success: false,
              error: 'Invalid email or password'
            });
          }

          const user = results[0];
          console.log('✅ User logged in (MySQL):', user.email);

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
        }
      );
    } else {
      console.log('💾 Using Memory storage for login');
      useMemoryStorage();
    }

    // Memory storage function for login
    function useMemoryStorage() {
      const user = memoryStorage.users.find(u => u.email === email && u.password === password);

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        });
      }

      console.log('✅ User logged in (memory):', user.email);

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
    }

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// CONTACT FORM
app.post('/api/send-message', (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ 
        success: false,
        error: 'All fields are required.' 
      });
    }

    console.log('📧 Contact form submission from:', email);
    console.log('💾 MySQL Connection Status:', checkDBConnection() ? 'CONNECTED' : 'DISCONNECTED');

    // If MySQL is connected
    if (checkDBConnection()) {
      console.log('🚀 Using MySQL for contact form...');
      const sql = 'INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)';
      db.query(sql, [name, email, subject, message], (err, result) => {
        if (err) {
          console.error('❌ Error inserting message:', err.message);
          console.log('💡 Falling back to memory storage');
          // Fallback to memory storage
          useMemoryStorage();
          return;
        }
        console.log('✅ Message saved to MySQL. Insert ID:', result.insertId);
        res.status(200).json({ 
          success: true, 
          message: 'Message saved successfully!' 
        });
      });
    } else {
      console.log('💾 Using Memory storage for contact form');
      useMemoryStorage();
    }

    // Memory storage function for contact form
    function useMemoryStorage() {
      memoryStorage.messages.push({
        id: memoryStorage.messages.length + 1,
        name,
        email,
        subject,
        message,
        createdAt: new Date()
      });
      
      console.log('✅ Message saved to memory:', email);
      res.status(200).json({ 
        success: true, 
        message: 'Message saved successfully!' 
      });
    }

  } catch (error) {
    console.error('❌ Contact form error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET ALL MESSAGES
app.get('/api/messages', (req, res) => {
  if (checkDBConnection()) {
    const sql = 'SELECT * FROM messages ORDER BY created_at DESC';
    db.query(sql, (err, results) => {
      if (err) {
        console.error('❌ Error fetching messages:', err);
        return res.status(500).json({ error: 'Database error while fetching messages.' });
      }
      res.status(200).json({ messages: results });
    });
  } else {
    res.status(200).json({ messages: memoryStorage.messages });
  }
});

// GET ALL USERS
app.get('/api/admin/users', (req, res) => {
  if (checkDBConnection()) {
    db.query('SELECT id, name, email, company, created_at FROM users ORDER BY created_at DESC', (err, results) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ users: results });
    });
  } else {
    res.json({ users: memoryStorage.users });
  }
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    database: checkDBConnection() ? 'MySQL Connected' : 'Using Memory Storage',
    timestamp: new Date().toISOString(),
    debug: {
      mysqlConnected: isMySQLConnected,
      dbState: db.state
    }
  });
});

// PAGE ROUTES
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/admin.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// WILDCARD ROUTE
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ERROR HANDLER
app.use((error, req, res, next) => {
  console.error('❌ Server Error:', error);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error' 
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 Contact forms: Ready`);
  console.log(`🔐 Authentication: Ready`);
  console.log(`💾 Storage: ${checkDBConnection() ? 'MySQL Database ✅' : 'In-Memory ⚠️'}`);
  console.log(`📊 Admin panel: http://localhost:${PORT}/admin.html`);
  
  // Debug info
  console.log(`🔍 Debug - MySQL Connected: ${checkDBConnection()}`);
  console.log(`🔍 Debug - DB State: ${db.state}`);
});

// GRACEFUL SHUTDOWN
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  if (checkDBConnection()) {
    db.end();
  }
  process.exit(0);
});