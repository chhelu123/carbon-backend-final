const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    // Basic Information
    name: { type: String, required: true },
    description: { type: String, required: true },
    projectType: { type: String, enum: ['mangrove', 'seagrass', 'saltmarsh', 'coastal', 'blue-forest'], default: 'mangrove' },
    developer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    // Location Details
    location: { type: String, required: false },
    state: String,
    district: String,
    coordinates: { type: String, required: true },
    nearestCity: String,
    
    // Project Specifications
    area: { type: Number, required: true },
    species: { type: String, required: true },
    plantingDensity: Number,
    expectedCredits: { type: Number, required: true },
    projectDuration: Number,
    
    // Environmental Details
    soilType: { type: String, enum: ['clay', 'sandy', 'loamy', 'saline', 'muddy'] },
    waterSource: { type: String, enum: ['tidal', 'freshwater', 'brackish', 'rainwater'] },
    climateZone: { type: String, enum: ['tropical', 'subtropical', 'temperate', 'arid'] },
    biodiversityImpact: String,
    
    // Technical Details
    restorationMethod: { type: String, enum: ['direct-seeding', 'nursery-transplant', 'natural-regeneration', 'assisted-regeneration'] },
    monitoringPlan: String,
    maintenancePlan: String,
    
    // Stakeholder Information
    communityInvolvement: String,
    localPartners: String,
    governmentApprovals: String,
    
    // Financial Details
    totalBudget: Number,
    fundingSources: String,
    
    // Timeline
    startDate: Date,
    completionDate: Date,
    
    // Additional Information
    challenges: String,
    sustainabilityMeasures: String,
    previousExperience: String,
    
    // System Fields
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    creditsIssued: { type: Number, default: 0 },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationDate: { type: Date },
    
    // Enhanced Features
    milestones: [{
        title: String,
        description: String,
        targetDate: Date,
        completedDate: Date,
        status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' }
    }],
    documents: [{
        name: String,
        type: { type: String, enum: ['land', 'drone', 'photo', 'report', 'certificate'] },
        filename: String,
        path: String,
        uploadDate: { type: Date, default: Date.now }
    }],
    gallery: [{
        title: String,
        filename: String,
        path: String,
        uploadDate: { type: Date, default: Date.now }
    }],
    blockchainTxHash: { type: String },
    sellerWalletAddress: { type: String } // Wallet address where BCC tokens are minted
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);