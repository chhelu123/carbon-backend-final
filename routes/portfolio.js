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
        
        // Check user has enough credits
        const portfolio = await CreditPortfolio.findOne({ 
            user: userId, 
            project: projectId 
        });
        
        if (!portfolio || portfolio.availableCredits < amount) {
            return res.status(400).json({ error: 'Insufficient credits' });
        }
        
        // Update portfolio
        portfolio.availableCredits -= amount;
        portfolio.retiredCredits += amount;
        await portfolio.save();
        
        // Generate certificate ID
        const certificateId = `CRT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Record transaction
        const transaction = new CreditTransaction({
            type: 'retirement',
            to: userId,
            project: projectId,
            amount,
            retirementReason: reason,
            certificateId
        });
        await transaction.save();
        
        res.json({ 
            success: true, 
            certificateId,
            transactionId: transaction._id 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get portfolio analytics
router.get('/analytics/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const portfolio = await CreditPortfolio.find({ user: userId })
            .populate('project');
        
        const transactions = await CreditTransaction.find({
            to: userId,
            type: 'purchase'
        }).populate('project');
        
        const totalCredits = portfolio.reduce((sum, p) => sum + p.totalCredits, 0);
        const totalInvestment = portfolio.reduce((sum, p) => sum + p.totalInvestment, 0);
        const retiredCredits = portfolio.reduce((sum, p) => sum + p.retiredCredits, 0);
        
        // Calculate environmental impact (simplified)
        const co2Offset = totalCredits * 1; // 1 credit = 1 ton CO2
        const treesEquivalent = Math.floor(co2Offset * 16); // 1 ton CO2 ≈ 16 trees
        
        res.json({
            totalCredits,
            totalInvestment,
            retiredCredits,
            availableCredits: totalCredits - retiredCredits,
            co2Offset,
            treesEquivalent,
            projectCount: portfolio.length,
            averagePrice: totalInvestment / totalCredits || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;