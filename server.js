const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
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

// Temporary in-memory OTP store
let otpStore = {};

app.post('/api/send-otp', async (req, res) => {
    console.log("Received request for /api/send-otp", req.body);
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ message: "Email is required" });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[email] = otp;

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Your Manak App Verification Code',
        text: `Your OTP code is: ${otp}\n\nUse this to verify your email.`
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Email sent to ${email} with OTP: ${otp}`);
        res.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
        console.error("Error sending email:", error);
        res.status(500).json({ success: false, message: "Failed to send email", error: error.toString() });
    }
});

app.post('/api/verify-otp', (req, res) => {
    const { email, otp } = req.body;
    console.log(`Verifying OTP for ${email}: ${otp}`);

    if (otpStore[email] === otp) {
        delete otpStore[email]; // Verify once then delete
        res.json({ success: true, message: "OTP verified successfully" });
    } else {
        res.json({ success: false, message: "Invalid OTP" });
    }
});

// 1. Signup (Create User)
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, phone } = req.body;
        console.log("Signup request:", { name, email, phone });

        // Check if user exists
        let existingUser = await User.findOne({ phone });
        if (existingUser) {
            return res.status(400).json({ message: "User with this phone already exists" });
        }

        const newUser = new User({ name, email, phone });
        await newUser.save();

        res.status(201).json({ message: "User created successfully", user: newUser });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error", error: err.message });
    }
});

// 2. Set PIN
app.post('/api/set-pin', async (req, res) => {
    try {
        const { phone, pin } = req.body;
        if (!pin || pin.length !== 4) {
            return res.status(400).json({ message: "Invalid PIN format. Must be 4 digits." });
        }

        // Find and update
        const user = await User.findOneAndUpdate(
            { phone },
            { pin },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ message: "PIN set successfully", user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error", error: err.message });
    }
});

// 3. Login (Phone + PIN)
app.post('/api/login', async (req, res) => {
    try {
        const { phone, pin } = req.body;

        // Find user
        const user = await User.findOne({ phone });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Check PIN (Plain text comparison as per current simple requirement)
        if (user.pin !== pin) {
            return res.status(400).json({ message: "Invalid PIN" });
        }

        res.json({ message: "Login Successful", user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error", error: err.message });
    }
});

app.get('/', (req, res) => {
    res.send("Manak API is running...");
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});

