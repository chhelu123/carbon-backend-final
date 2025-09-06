const mongoose = require('mongoose');

const creditPortfolioSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    project: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Project', 
        required: true 
    },
    totalCredits: { 
        type: Number, 
        required: true, 
        default: 0 
    },
    availableCredits: { 
        type: Number, 
        required: true, 
        default: 0 
    },
    retiredCredits: { 
        type: Number, 
        default: 0 
    },
    averagePurchasePrice: { 
        type: Number, 
        default: 0 
    },
    totalInvestment: { 
        type: Number, 
        default: 0 
    }
}, { timestamps: true });

creditPortfolioSchema.index({ user: 1, project: 1 }, { unique: true });

module.exports = mongoose.model('CreditPortfolio', creditPortfolioSchema);