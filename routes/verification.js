const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const CreditTransaction = require('../models/CreditTransaction');
const web3Service = require('../blockchain/web3Service');

// Verify project (NCCR admin)
router.post('/verify/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { carbonCredits, verifierId, approve, sellerWalletAddress } = req.body;
        
        const project = await Project.findById(id);
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }
        
        project.status = approve ? 'approved' : 'rejected';
        project.verifiedBy = verifierId;
        project.verificationDate = new Date();
        
        if (approve && carbonCredits > 0) {
            project.creditsIssued = carbonCredits;
            
            // Validate seller wallet address
            if (!sellerWalletAddress) {
                return res.status(400).json({ error: 'Seller wallet address is required for token minting' });
            }
            
            // Register project on blockchain and mint credits (only for approved projects)
            try {
                // First register the project on blockchain
                const ipfsHash = 'QmHash' + Math.random().toString(36).substr(2, 9);
                const registerTxHash = await web3Service.registerProject(
                    project._id.toString(),
                    ipfsHash,
                    project.area
                );
                
                console.log('Project registered on blockchain:', registerTxHash);
                
                // Then verify and mint credits to seller's wallet
                const verifyTxHash = await web3Service.verifyProject(
                    project._id.toString(),
                    carbonCredits,
                    sellerWalletAddress
                );
                
                console.log('Blockchain verification and minting successful:', verifyTxHash);
                console.log(`Minted ${carbonCredits} BCC tokens to ${sellerWalletAddress}`);
                
                project.blockchainTxHash = verifyTxHash;
                project.sellerWalletAddress = sellerWalletAddress; // Store seller wallet
                
            } catch (blockchainError) {
                console.log('Blockchain operations failed:', blockchainError.message);
                return res.status(500).json({ error: 'Failed to mint tokens: ' + blockchainError.message });
            }
            
            // Create credit issuance transaction
            const transaction = new CreditTransaction({
                project: project._id,
                to: project.developer,
                amount: carbonCredits,
                type: 'issue'
            });
            await transaction.save();
        } else if (!approve) {
            console.log('Project rejected - no blockchain registration');
        }
        
        await project.save();
        
        res.json({
            success: true,
            projectId: id,
            status: project.status,
            creditsIssued: project.creditsIssued,
            sellerWallet: project.sellerWalletAddress,
            message: `Project ${approve ? 'approved and tokens minted' : 'rejected'} successfully`
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get pending verifications
router.get('/pending', async (req, res) => {
    try {
        const pending = await Project.find({ status: 'pending' })
            .populate('developer', 'name email')
            .sort({ createdAt: -1 });
        
        res.json(pending);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get admin verification history
router.get('/history', async (req, res) => {
    try {
        const history = await Project.find({ 
            status: { $in: ['approved', 'rejected'] },
            verifiedBy: { $exists: true }
        })
            .populate('developer', 'name email')
            .populate('verifiedBy', 'name email')
            .sort({ verificationDate: -1 });
        
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;