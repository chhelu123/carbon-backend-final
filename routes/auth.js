const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        console.log('Found user:', user ? { id: user._id, email: user.email, role: user.role } : 'null');
        
        if (!user || !await user.comparePassword(password)) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        const userResponse = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            walletAddress: user.walletAddress || null
        };
        
        console.log('Sending user response:', userResponse);
        
        res.json({
            token,
            user: userResponse
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Register
router.post('/register', async (req, res) => {
    try {
        const { 
            name, email, password, role, phone, address, city, state, pincode,
            organizationName, organizationType, registrationNumber, website
        } = req.body;
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }
        
        const user = new User({ 
            name, email, password, role, phone, address, city, state, pincode,
            organizationName, organizationType, registrationNumber, website
        });
        await user.save();
        
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.status(201).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organizationName: user.organizationName
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Connect wallet
router.post('/connect-wallet', async (req, res) => {
    try {
        const { walletAddress, userId } = req.body;
        
        if (!walletAddress || !userId) {
            return res.status(400).json({ error: 'Wallet address and user ID required' });
        }
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        user.walletAddress = walletAddress;
        await user.save();
        
        res.json({ 
            success: true, 
            message: 'Wallet connected successfully',
            walletAddress: user.walletAddress
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update wallet address
router.post('/update-wallet', async (req, res) => {
    try {
        const { userId, walletAddress } = req.body;
        console.log('Updating wallet for user:', userId, 'with address:', walletAddress);
        
        const result = await User.findByIdAndUpdate(userId, { walletAddress }, { new: true });
        console.log('Wallet update result:', result ? { id: result._id, walletAddress: result.walletAddress } : 'null');
        
        res.json({ success: true, message: 'Wallet address updated' });
    } catch (error) {
        console.error('Wallet update error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;