// routes/contact.js

const express = require('express');
const router = express.Router();
const db = require('../db/connection'); // Import your MySQL connection file
// const emailService = require('../utils/emailService'); // optional email integration

// 📩 Contact form submission
router.post('/', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        // ----------------------------
        // ✅ Validate required fields
        // ----------------------------
        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                error: 'All fields are required'
            });
        }

        // ----------------------------
        // ✅ Validate email format
        // ----------------------------
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid email address'
            });
        }

        // ----------------------------
        // 💾 Save message to MySQL
        // ----------------------------
        const sql = `
            INSERT INTO messages (name, email, subject, message)
            VALUES (?, ?, ?, ?)
        `;
        db.query(sql, [name, email, subject, message], (err, result) => {
            if (err) {
                console.error('❌ Database error:', err);
                return res.status(500).json({
                    success: false,
                    error: 'Failed to save message to the database'
                });
            }

            // Log success to the console for debugging
            console.log('✅ Message saved:', { id: result.insertId, name, email, subject });

            // ----------------------------
            // ✉️ Optionally send email
            // ----------------------------
            /*
            const emailResult = await emailService.sendContactEmail({
                name,
                email,
                subject,
                message
            });

            if (!emailResult.success) {
                console.error('Email service error:', emailResult.error);
            }
            */

            // ----------------------------
            // ✅ Send success response
            // ----------------------------
            res.json({
                success: true,
                message: 'Contact form submitted successfully. We will get back to you soon!'
            });
        });
    } catch (error) {
        console.error('❌ Contact form error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

module.exports = router;
