const express = require('express');
const router = express.Router();
const CreditListing = require('../models/CreditListing');
const CreditTransaction = require('../models/CreditTransaction');
const Wallet = require('../models/Wallet');
const Project = require('../models/Project');

// Get all active listings
router.get('/listings', async (req, res) => {
    try {
        const listings = await CreditListing.find({ isActive: true, creditsAvailable: { $gt: 0 } })
            .populate('project', 'name location')
            .populate('seller', 'name')
            .sort({ createdAt: -1 });
        res.json(listings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create listing (sell credits)
router.post('/list', async (req, res) => {
    try {
        const { projectId, creditsToSell, pricePerCredit, description } = req.body;
        
        const project = await Project.findById(projectId);
        if (!project || project.creditsIssued < creditsToSell) {
            return res.status(400).json({ error: 'Insufficient credits available' });
        }
        
        const listing = new CreditListing({
            project: projectId,
            seller: project.developer,
            creditsAvailable: creditsToSell,
            pricePerCredit: pricePerCredit,
            totalCredits: creditsToSell,
            description: description
        });
        
        await listing.save();
        
        // Reduce available credits from project
        project.creditsIssued -= creditsToSell;
        await project.save();
        
        res.json({ success: true, listingId: listing._id, message: 'Credits listed for sale' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Purchase credits
router.post('/purchase', async (req, res) => {
    try {
        const { listingId, creditsToBuy, buyerId } = req.body;
        
        const listing = await CreditListing.findById(listingId).populate('project');
        if (!listing || listing.creditsAvailable < creditsToBuy) {
            return res.status(400).json({ error: 'Insufficient credits available' });
        }
        
        const totalAmount = creditsToBuy * listing.pricePerCredit;
        
        // Create transaction
        const transaction = new CreditTransaction({
            project: listing.project._id,
            from: listing.seller,
            to: buyerId,
            amount: creditsToBuy,
            pricePerCredit: listing.pricePerCredit,
            totalPrice: totalAmount,
            type: 'purchase',
            status: 'completed'
        });
        await transaction.save();
        
        // Update or create buyer's portfolio
        const CreditPortfolio = require('../models/CreditPortfolio');
        let portfolio = await CreditPortfolio.findOne({ 
            user: buyerId, 
            project: listing.project._id 
        });
        
        if (portfolio) {
            const newTotal = portfolio.totalCredits + creditsToBuy;
            const newInvestment = portfolio.totalInvestment + totalAmount;
            portfolio.totalCredits = newTotal;
            portfolio.availableCredits += creditsToBuy;
            portfolio.totalInvestment = newInvestment;
            portfolio.averagePurchasePrice = newInvestment / newTotal;
        } else {
            portfolio = new CreditPortfolio({
                user: buyerId,
                project: listing.project._id,
                totalCredits: creditsToBuy,
                availableCredits: creditsToBuy,
                totalInvestment: totalAmount,
                averagePurchasePrice: listing.pricePerCredit
            });
        }
        await portfolio.save();
        
        // Update listing
        listing.creditsAvailable -= creditsToBuy;
        if (listing.creditsAvailable === 0) {
            listing.isActive = false;
        }
        await listing.save();
        
        // Update wallets
        let sellerWallet = await Wallet.findOne({ user: listing.seller });
        if (!sellerWallet) {
            sellerWallet = new Wallet({ user: listing.seller });
        }
        sellerWallet.balance += totalAmount;
        sellerWallet.totalAmountEarned += totalAmount;
        await sellerWallet.save();
        
        let buyerWallet = await Wallet.findOne({ user: buyerId });
        if (!buyerWallet) {
            buyerWallet = new Wallet({ user: buyerId, balance: 100000 }); // Demo balance
        }
        buyerWallet.balance -= totalAmount;
        buyerWallet.totalCreditsOwned += creditsToBuy;
        buyerWallet.totalAmountSpent += totalAmount;
        await buyerWallet.save();
        
        res.json({
            success: true,
            transactionId: transaction._id,
            message: `Successfully purchased ${creditsToBuy} credits for $${totalAmount.toLocaleString()}`
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get user wallet
router.get('/wallet/:userId', async (req, res) => {
    try {
        let wallet = await Wallet.findOne({ user: req.params.userId });
        if (!wallet) {
            wallet = new Wallet({ 
                user: req.params.userId, 
                balance: req.query.role === 'buyer' ? 100000 : 0 // Demo balance for buyers
            });
            await wallet.save();
        }
        res.json(wallet);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;