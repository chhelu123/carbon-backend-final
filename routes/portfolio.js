const express = require('express');
const router = express.Router();
const CreditPortfolio = require('../models/CreditPortfolio');
const CreditTransaction = require('../models/CreditTransaction');
const Project = require('../models/Project');

// Get user's credit portfolio
router.get('/credits/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const portfolio = await CreditPortfolio.find({ user: userId })
            .populate('project', 'name description location area status')
            .sort({ createdAt: -1 });
        
        res.json(portfolio);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get user's transaction history
router.get('/transactions/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const transactions = await CreditTransaction.find({
            $or: [{ from: userId }, { to: userId }]
        })
        .populate('project', 'name location')
        .populate('from', 'name')
        .populate('to', 'name')
        .sort({ createdAt: -1 });
        
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Transfer credits
router.post('/transfer', async (req, res) => {
    try {
        const { fromUserId, toWalletAddress, projectId, amount } = req.body;
        
        // Find recipient by wallet address
        const User = require('../models/User');
        const recipient = await User.findOne({ walletAddress: toWalletAddress });
        if (!recipient) {
            return res.status(404).json({ error: 'Recipient wallet not found' });
        }
        
        // Check sender has enough credits
        const senderPortfolio = await CreditPortfolio.findOne({ 
            user: fromUserId, 
            project: projectId 
        });
        
        if (!senderPortfolio || senderPortfolio.availableCredits < amount) {
            return res.status(400).json({ error: 'Insufficient credits' });
        }
        
        // Update sender portfolio
        senderPortfolio.availableCredits -= amount;
        senderPortfolio.totalCredits -= amount;
        await senderPortfolio.save();
        
        // Update or create recipient portfolio
        let recipientPortfolio = await CreditPortfolio.findOne({ 
            user: recipient._id, 
            project: projectId 
        });
        
        if (recipientPortfolio) {
            recipientPortfolio.availableCredits += amount;
            recipientPortfolio.totalCredits += amount;
        } else {
            recipientPortfolio = new CreditPortfolio({
                user: recipient._id,
                project: projectId,
                totalCredits: amount,
                availableCredits: amount
            });
        }
        await recipientPortfolio.save();
        
        // Record transaction
        const transaction = new CreditTransaction({
            type: 'transfer',
            from: fromUserId,
            to: recipient._id,
            project: projectId,
            amount
        });
        await transaction.save();
        
        res.json({ success: true, transactionId: transaction._id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Retire credits
router.post('/retire', async (req, res) => {
    try {
        const { userId, projectId, amount, reason } = req.body;
        
        console.log('Retire request:', { userId, projectId, amount, reason });
        
        // Validate input
        if (!userId || !projectId || !amount || !reason) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        // Check user has enough credits
        const portfolio = await CreditPortfolio.findOne({ 
            user: userId, 
            project: projectId 
        });
        
        console.log('Portfolio found:', portfolio);
        
        if (!portfolio) {
            return res.status(404).json({ error: 'No credits found for this project' });
        }
        
        if (portfolio.availableCredits < amount) {
            return res.status(400).json({ 
                error: `Insufficient credits. Available: ${portfolio.availableCredits}, Requested: ${amount}` 
            });
        }
        
        // Update portfolio
        portfolio.availableCredits -= amount;
        portfolio.retiredCredits = (portfolio.retiredCredits || 0) + amount;
        await portfolio.save();
        
        // Generate certificate ID
        const certificateId = `CRT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Record transaction
        const transaction = new CreditTransaction({
            type: 'retirement',
            to: userId,
            project: projectId,
            amount: parseInt(amount),
            retirementReason: reason,
            certificateId
        });
        await transaction.save();
        
        console.log('Retirement successful:', { certificateId, transactionId: transaction._id });
        
        res.json({ 
            success: true, 
            certificateId,
            transactionId: transaction._id 
        });
    } catch (error) {
        console.error('Retire error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get portfolio analytics
router.get('/analytics/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const portfolio = await CreditPortfolio.find({ user: userId })
            .populate('project');
        
        const totalCredits = portfolio.reduce((sum, p) => sum + (p.totalCredits || 0), 0);
        const totalInvestment = portfolio.reduce((sum, p) => sum + (p.totalInvestment || 0), 0);
        const retiredCredits = portfolio.reduce((sum, p) => sum + (p.retiredCredits || 0), 0);
        const availableCredits = portfolio.reduce((sum, p) => sum + (p.availableCredits || 0), 0);
        
        // Calculate environmental impact
        const co2Offset = totalCredits * 1; // 1 credit = 1 ton CO2
        const treesEquivalent = Math.floor(co2Offset * 16); // 1 ton CO2 ≈ 16 trees
        
        res.json({
            totalCredits: totalCredits || 0,
            totalInvestment: totalInvestment || 0,
            retiredCredits: retiredCredits || 0,
            availableCredits: availableCredits || 0,
            co2Offset: co2Offset || 0,
            treesEquivalent: treesEquivalent || 0,
            projectCount: portfolio.length || 0,
            averagePrice: totalCredits > 0 ? (totalInvestment / totalCredits) : 0
        });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;