const nodemailer = require('nodemailer');

// Create transporter (using Gmail as example)
const createTransporter = () => {
    // If email credentials are not set, return null
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.log('Email credentials not configured. Skipping email sending.');
        return null;
    }

    return nodemailer.createTransporter({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Send contact form email
const sendContactEmail = async (contactData) => {
    try {
        const transporter = createTransporter();
        
        if (!transporter) {
            return { success: true, skipped: true }; // Skip email if not configured
        }

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.CONTACT_EMAIL || process.env.EMAIL_USER,
            subject: `New Contact Form: ${contactData.subject}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #0056b3;">New Contact Form Submission</h2>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
                        <p><strong>Name:</strong> ${contactData.name}</p>
                        <p><strong>Email:</strong> ${contactData.email}</p>
                        <p><strong>Subject:</strong> ${contactData.subject}</p>
                        <p><strong>Message:</strong></p>
                        <div style="background: white; padding: 15px; border-radius: 4px; border-left: 4px solid #ff9800;">
                            ${contactData.message.replace(/\n/g, '<br>')}
                        </div>
                    </div>
                    <p style="margin-top: 20px; color: #6c757d; font-size: 14px;">
                        This email was sent from the Vickhardth Automation contact form.
                    </p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        
        return { success: true };
    } catch (error) {
        console.error('Email sending error:', error);
        return { 
            success: false, 
            error: error.message 
        };
    }
};

module.exports = {
    sendContactEmail
};