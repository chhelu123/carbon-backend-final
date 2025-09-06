const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'developer', 'buyer'], required: true },
    
    // Contact Information
    phone: String,
    address: String,
    city: String,
    state: String,
    country: { type: String, default: 'India' },
    pincode: String,
    
    // Organization Details (for developers and buyers)
    organizationName: String,
    organizationType: { type: String, enum: ['ngo', 'government', 'private', 'cooperative', 'individual'] },
    registrationNumber: String,
    website: String,
    
    // Verification Documents
    documents: [{
        type: { type: String, enum: ['identity', 'organization', 'address', 'tax'] },
        filename: String,
        path: String,
        uploadDate: { type: Date, default: Date.now }
    }],
    
    // Blockchain
    walletAddress: String,
    
    // Status
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false }
}, { timestamps: true });

userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

userSchema.methods.comparePassword = async function(password) {
    return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);