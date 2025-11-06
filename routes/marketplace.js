const express = require('express');
const { ethers } = require('ethers');
const CreditListing = require('../models/CreditListing');
const CreditTransaction = require('../models/CreditTransaction');
const User = require('../models/User');
const Project = require('../models/Project');
const router = express.Router();

// Auth middleware
const auth = require('../middleware/auth');

const provider = new ethers.providers.JsonRpcProvider(process.env.BLOCKCHAIN_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const marketplaceABI = [
  "function listCredit(uint256 _creditAmount, uint256 _polPrice, uint256 _usdcPrice) external",
  "function buyWithPOL(uint256 _listingId) external payable",
  "function buyWithUSDC(uint256 _listingId) external",
  "function cancelListing(uint256 _listingId) external",
  "function getActiveListing(uint256 _listingId) external view returns (tuple(uint256 id, address seller, uint256 creditAmount, uint256 polPrice, uint256 usdcPrice, bool active, uint256 createdAt))",
  "function nextListingId() external view returns (uint256)",
  "event CreditListed(uint256 indexed listingId, address indexed seller, uint256 creditAmount, uint256 polPrice, uint256 usdcPrice)",
  "event CreditSold(uint256 indexed listingId, address indexed buyer, address indexed seller, uint256 creditAmount, string paymentMethod)"
];

// Get all active listings
router.get('/listings', async (req, res) => {
  try {
    const listings = await CreditListing.find({ isActive: true })
      .populate('project', 'name description location')
      .populate('seller', 'name organizationName')
      .sort({ createdAt: -1 });

    res.json({ success: true, listings });
  } catch (error) {
    console.error('Marketplace listings error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get specific listing
router.get('/listings/:id', auth, async (req, res) => {
  try {
    const marketplaceContract = new ethers.Contract(
      process.env.MARKETPLACE_CONTRACT,
      marketplaceABI,
      provider
    );

    const listing = await marketplaceContract.getActiveListing(req.params.id);
    
    if (!listing.active) {
      return res.status(404).json({ success: false, error: 'Listing not found or inactive' });
    }

    const seller = await User.findOne({ walletAddress: listing.seller });

    res.json({
      success: true,
      listing: {
        id: listing.id.toString(),
        seller: listing.seller,
        sellerName: seller ? seller.name : 'Unknown',
        sellerOrg: seller ? seller.organizationName : null,
        creditAmount: ethers.utils.formatEther(listing.creditAmount),
        polPrice: ethers.utils.formatEther(listing.polPrice),
        usdcPrice: ethers.utils.formatUnits(listing.usdcPrice, 6),
        createdAt: new Date(Number(listing.createdAt) * 1000)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List credits for sale
router.post('/list', auth, async (req, res) => {
  try {
    console.log('List credits request:', req.body);
    const { creditAmount, pricePerCredit, projectId, userId, description, contractListingId } = req.body;
    
    if (!creditAmount || !pricePerCredit || !projectId) {
      console.log('Missing required fields:', { creditAmount, pricePerCredit, projectId });
      return res.status(400).json({ success: false, error: 'Credit amount, price, and project required' });
    }
    
    const user = await User.findById(userId);
    console.log('Found user:', user ? { id: user._id, walletAddress: user.walletAddress } : 'null');
    if (!user) {
      console.log('User not found');
      return res.status(400).json({ success: false, error: 'User not found' });
    }
    
    if (!user.walletAddress) {
      console.log('User validation failed - no wallet');
      return res.status(400).json({ success: false, error: 'Please connect your wallet first to list credits' });
    }
    
    // Check project ownership and available credits
    const project = await Project.findById(projectId);
    console.log('Found project:', project ? { id: project._id, developer: project.developer, creditsIssued: project.creditsIssued } : 'null');
    if (!project) {
      console.log('Project not found');
      return res.status(400).json({ success: false, error: 'Project not found' });
    }
    if (project.developer.toString() !== userId) {
      console.log('Project ownership check failed:', { projectDeveloper: project.developer.toString(), userId });
      return res.status(400).json({ success: false, error: 'Project not owned by user' });
    }
    
    // Check how many credits are already listed for this project
    const existingListings = await CreditListing.find({ 
      project: projectId, 
      seller: userId, 
      isActive: true 
    });
    console.log('Existing listings:', existingListings.length);
    
    // Also check sold credits from transactions
    const soldCredits = await CreditTransaction.find({
      from: userId,
      project: projectId,
      type: 'purchase'
    });
    const totalSold = soldCredits.reduce((sum, tx) => sum + tx.amount, 0);
    
    const alreadyListed = existingListings.reduce((sum, listing) => sum + listing.creditsAvailable, 0);
    const availableToList = project.creditsIssued - alreadyListed - totalSold;
    console.log('Credits check:', { creditsIssued: project.creditsIssued, alreadyListed, totalSold, availableToList, requestedAmount: creditAmount });
    
    if (creditAmount > availableToList) {
      console.log('Insufficient credits available');
      return res.status(400).json({ 
        success: false, 
        error: `Only ${availableToList} credits available to list. ${alreadyListed} already listed, ${totalSold} already sold.` 
      });
    }
    
    // Create listing in database with seller wallet address
    console.log('Creating listing with data:', {
      project: projectId,
      seller: userId,
      creditsAvailable: creditAmount,
      pricePerCredit: pricePerCredit,
      sellerWallet: user.walletAddress,
      contractListingId: contractListingId
    });
    
    const listing = new CreditListing({
      project: projectId,
      seller: userId,
      creditsAvailable: creditAmount,
      pricePerCredit: pricePerCredit,
      totalCredits: creditAmount,
      description: description || 'High-quality verified carbon credits',
      isActive: true,
      sellerWallet: user.walletAddress,
      contractListingId: contractListingId
    });
    
    await listing.save();
    console.log('Listing saved successfully:', listing._id);
    
    res.json({ 
      success: true, 
      message: 'Credits listed successfully',
      listingId: listing._id,
      walletAddress: user.walletAddress,
      contractParams: {
        creditAmount: creditAmount,
        polPrice: 0,
        usdcPrice: ethers.utils.parseUnits(pricePerCredit.toString(), 6).toString()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Purchase credits
router.post('/purchase', async (req, res) => {
  console.log('=== PURCHASE REQUEST RECEIVED ===');
  console.log('Request body:', req.body);
  try {
    const { listingId, amount, buyerId } = req.body;
    const creditsToBuy = Number(amount) || 0;
    
    console.log('Parsed values:', { listingId, creditsToBuy, buyerId });
    
    const buyer = await User.findById(buyerId);
    console.log('Found buyer:', buyer ? { id: buyer._id, walletAddress: buyer.walletAddress } : 'null');
    if (!buyer) {
      console.log('Buyer not found');
      return res.status(400).json({ success: false, error: 'Buyer not found' });
    }
    if (!buyer.walletAddress) {
      console.log('Buyer wallet not connected');
      return res.status(400).json({ success: false, error: 'Buyer wallet not connected' });
    }
    
    const listing = await CreditListing.findById(listingId).populate('seller');
    console.log('Found listing:', listing ? { id: listing._id, isActive: listing.isActive, creditsAvailable: listing.creditsAvailable } : 'null');
    if (!listing) {
      console.log('Listing not found');
      return res.status(404).json({ success: false, error: 'Listing not found' });
    }
    if (!listing.isActive) {
      console.log('Listing not active');
      return res.status(400).json({ success: false, error: 'Listing not active' });
    }
    
    if (creditsToBuy <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid purchase amount' });
    }
    
    if (creditsToBuy > Number(listing.creditsAvailable)) {
      return res.status(400).json({ success: false, error: 'Not enough credits available' });
    }
    
    // Update listing - remove purchased credits or deactivate if all sold
    const currentCredits = Number(listing.creditsAvailable);
    const buyAmount = Number(creditsToBuy);
    const remainingCredits = currentCredits - buyAmount;
    
    console.log('Credits calculation:', { currentCredits, buyAmount, remainingCredits });
    
    if (remainingCredits <= 0) {
      listing.isActive = false;
      listing.creditsAvailable = 0;
    } else {
      listing.creditsAvailable = remainingCredits;
    }
    
    await listing.save();
    
    // Record transaction
    const transaction = new CreditTransaction({
      type: 'purchase',
      from: listing.seller._id,
      to: buyerId,
      project: listing.project,
      amount: creditsToBuy,
      pricePerCredit: listing.pricePerCredit,
      totalPrice: listing.pricePerCredit * creditsToBuy,
      status: 'completed'
    });
    
    await transaction.save();
    
    // Update or create buyer's portfolio
    const CreditPortfolio = require('../models/CreditPortfolio');
    let portfolio = await CreditPortfolio.findOne({ 
      user: buyerId, 
      project: listing.project 
    });
    
    if (portfolio) {
      portfolio.totalCredits += creditsToBuy;
      portfolio.availableCredits += creditsToBuy;
      portfolio.totalInvestment += (listing.pricePerCredit * creditsToBuy);
      portfolio.averagePurchasePrice = portfolio.totalInvestment / portfolio.totalCredits;
    } else {
      portfolio = new CreditPortfolio({
        user: buyerId,
        project: listing.project,
        totalCredits: creditsToBuy,
        availableCredits: creditsToBuy,
        retiredCredits: 0,
        totalInvestment: listing.pricePerCredit * creditsToBuy,
        averagePurchasePrice: listing.pricePerCredit
      });
    }
    
    await portfolio.save();
    
    res.json({ 
      success: true, 
      message: remainingCredits === 0 ? 'All credits purchased - listing removed' : 'Credits purchased successfully',
      buyerWallet: buyer.walletAddress,
      sellerWallet: listing.sellerWallet,
      totalPrice: listing.pricePerCredit * creditsToBuy,
      remainingCredits: remainingCredits
    });
  } catch (error) {
    console.error('Purchase error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update contract listing ID
router.post('/update-contract-id', auth, async (req, res) => {
  try {
    const { listingId, contractListingId } = req.body;
    
    await CreditListing.findByIdAndUpdate(listingId, {
      contractListingId: parseInt(contractListingId)
    });
    
    res.json({ success: true, message: 'Contract listing ID updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user wallet info
router.get('/wallet/:userId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    res.json({ 
      success: true, 
      wallet: {
        address: user.walletAddress,
        connected: !!user.walletAddress
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get available credits for a project
router.get('/available-credits/:projectId/:userId', auth, async (req, res) => {
  try {
    const { projectId, userId } = req.params;
    
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    // Get active listings
    const existingListings = await CreditListing.find({ 
      project: projectId, 
      seller: userId, 
      isActive: true 
    });
    
    // Get sold credits
    const soldCredits = await CreditTransaction.find({
      from: userId,
      project: projectId,
      type: 'purchase'
    });
    
    const alreadyListed = existingListings.reduce((sum, listing) => sum + listing.creditsAvailable, 0);
    const totalSold = soldCredits.reduce((sum, tx) => sum + tx.amount, 0);
    const availableToList = project.creditsIssued - alreadyListed - totalSold;
    
    res.json({ 
      success: true, 
      availableCredits: Math.max(0, availableToList),
      totalIssued: project.creditsIssued,
      alreadyListed,
      totalSold
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get marketplace events
router.get('/events', auth, async (req, res) => {
  try {
    const marketplaceContract = new ethers.Contract(
      process.env.MARKETPLACE_CONTRACT,
      marketplaceABI,
      provider
    );

    const listedFilter = marketplaceContract.filters.CreditListed();
    const soldFilter = marketplaceContract.filters.CreditSold();

    const listedEvents = await marketplaceContract.queryFilter(listedFilter, -1000);
    const soldEvents = await marketplaceContract.queryFilter(soldFilter, -1000);

    const events = [...listedEvents, ...soldEvents].sort((a, b) => b.blockNumber - a.blockNumber);

    res.json({ success: true, events: events.slice(0, 50) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;