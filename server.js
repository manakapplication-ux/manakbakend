const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Improved CORS for Web and Mobile
app.use(cors({
    origin: '*', // Allow all for debugging, can be restricted later
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

const PORT = process.env.PORT || 5000;
// Using the provided connection string. Added 'manak_db' database name.
const MONGO_URI = 'mongodb+srv://seoamaravathisoftware:V4XPLoIYUW4tDTWy@photoartstudio54.viveb.mongodb.net/manak_db?retryWrites=true&w=majority';

// Connect to MongoDB
mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Models
const User = require('./models/User');

// Routes
const nodemailer = require('nodemailer');

// Log environment variable status (don't log the values for security)
console.log('Email User configured:', !!process.env.EMAIL_USER);
console.log('Email Pass configured:', !!process.env.EMAIL_PASS);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    tls: {
        rejectUnauthorized: false
    }
});

// Verify transporter connection on startup
transporter.verify((error, success) => {
    if (error) {
        console.error('Transporter Verification Error:', error);
    } else {
        console.log('Server is ready to send emails');
    }
});

// Temporary in-memory OTP store
let otpStore = {};

app.post('/api/send-otp', async (req, res) => {
    console.log("Received request for /api/send-otp:", req.body);
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ success: false, message: "Email is required" });
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error("Email credentials missing in environment variables!");
        return res.status(500).json({ success: false, message: "Backend email service not configured." });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[email] = otp;

    const mailOptions = {
        from: `"Manak App" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Verification Code: ' + otp,
        text: `Hello,\n\nYour verification code for the Manak App is: ${otp}\n\nPlease enter this code to proceed.\n\nThank you!`
    };

    try {
        console.log(`Attempting to send OTP email to ${email}...`);
        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully: ${info.messageId}`);
        res.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
        console.error("Nodemailer Error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to send email. Please check backend logs.",
            error: error.toString()
        });
    }
});

app.post('/api/verify-otp', (req, res) => {
    const { email, otp } = req.body;
    console.log(`Verifying OTP for ${email}: Received ${otp}, Expected ${otpStore[email]}`);

    if (otpStore[email] && otpStore[email] === otp) {
        delete otpStore[email]; // Verify once then delete
        res.json({ success: true, message: "OTP verified successfully" });
    } else {
        res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }
});

// 1. Signup (Create User)
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, phone } = req.body;
        console.log("Signup attempt for:", { name, email, phone });

        // Check if user exists
        let existingUser = await User.findOne({ phone });
        if (existingUser) {
            return res.status(400).json({ success: false, message: "User with this phone already exists" });
        }

        const newUser = new User({ name, email, phone });
        await newUser.save();

        res.status(201).json({ success: true, message: "User created successfully", user: newUser });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ success: false, message: "Server Error during signup", error: err.message });
    }
});

// 2. Set PIN
app.post('/api/set-pin', async (req, res) => {
    try {
        const { phone, pin } = req.body;
        console.log(`Setting PIN for ${phone}`);
        if (!pin || pin.length !== 4) {
            return res.status(400).json({ success: false, message: "Invalid PIN format. Must be 4 digits." });
        }

        // Find and update
        const user = await User.findOneAndUpdate(
            { phone },
            { pin },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.json({ success: true, message: "PIN set successfully", user });
    } catch (err) {
        console.error("Set-PIN Error:", err);
        res.status(500).json({ success: false, message: "Server Error", error: err.message });
    }
});

// 3. Login (Phone + PIN)
app.post('/api/login', async (req, res) => {
    try {
        const { phone, pin } = req.body;
        console.log(`Login attempt for phone: ${phone}`);

        // Find user
        const user = await User.findOne({ phone });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Check PIN (Plain text comparison as per current simple requirement)
        if (user.pin !== pin) {
            return res.status(400).json({ success: false, message: "Invalid PIN" });
        }

        res.json({ success: true, message: "Login Successful", user });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ success: false, message: "Server Error", error: err.message });
    }
});

app.get('/', (req, res) => {
    res.send("Manak API is running...");
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});


