const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    balance: { type: Number, default: 0 },
    totalCreditsOwned: { type: Number, default: 0 },
    totalCreditsEarned: { type: Number, default: 0 },
    totalAmountEarned: { type: Number, default: 0 },
    totalAmountSpent: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Wallet', walletSchema);