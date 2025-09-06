const mongoose = require('mongoose');

const creditTransactionSchema = new mongoose.Schema({
    type: { 
        type: String, 
        enum: ['purchase', 'transfer', 'retirement', 'issue'], 
        required: true 
    },
    from: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
    },
    to: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    project: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Project', 
        required: true 
    },
    amount: { 
        type: Number, 
        required: true 
    },
    pricePerCredit: { 
        type: Number 
    },
    totalPrice: { 
        type: Number 
    },
    txHash: String,
    status: { 
        type: String, 
        enum: ['pending', 'completed', 'failed'], 
        default: 'completed' 
    },
    retirementReason: String,
    certificateId: String
}, { timestamps: true });

module.exports = mongoose.model('CreditTransaction', creditTransactionSchema);