const express = require('express');
const router = express.Router();

// Simple in-memory storage (replace with database in production)
const users = [];

// Register endpoint
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, company } = req.body;

        // Validate required fields
        if (!name || !email || !password || !company) {
            return res.status(400).json({
                success: false,
                error: 'All fields are required'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid email address'
            });
        }

        // Check if user already exists
        const existingUser = users.find(user => user.email === email);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'User already exists with this email'
            });
        }

        // Create new user (in production, hash the password)
        const newUser = {
            id: users.length + 1,
            name,
            email,
            password, // In production, hash this password
            company,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);

        console.log('👤 New user registered:', { name, email, company });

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

    } catch (error) {
        console.error('❌ Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Email and password are required'
            });
        }

        // Find user
        const user = users.find(u => u.email === email && u.password === password);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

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

    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

module.exports = router;