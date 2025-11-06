const mongoose = require('mongoose');

const creditListingSchema = new mongoose.Schema({
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    creditsAvailable: { type: Number, required: true },
    pricePerCredit: { type: Number, required: true },
    totalCredits: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    description: { type: String },
    sellerWallet: { type: String }, // Seller's wallet address
    contractListingId: { type: Number } // Contract listing ID when created on blockchain
}, { timestamps: true });

module.exports = mongoose.model('CreditListing', creditListingSchema);