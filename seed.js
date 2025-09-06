const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
require('dotenv').config();

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Project.deleteMany({});

        // Create demo users
        const admin = new User({
            name: 'NCCR Admin',
            email: 'admin@nccr.gov.in',
            password: 'anything',
            role: 'admin'
        });

        const developer = new User({
            name: 'Green Earth NGO',
            email: 'ngo@example.com',
            password: 'anything',
            role: 'developer',
            walletAddress: '0x1234567890abcdef'
        });

        const buyer = new User({
            name: 'Credits Buyer Corp',
            email: 'buyer@company.com',
            password: 'anything',
            role: 'buyer',
            walletAddress: '0xabcdef1234567890'
        });

        await admin.save();
        await developer.save();
        await buyer.save();

        // Create demo projects
        const project1 = new Project({
            name: 'Sundarbans Mangrove Restoration',
            description: 'Large-scale mangrove restoration in the Sundarbans delta',
            projectType: 'mangrove',
            developer: developer._id,
            location: 'West Bengal, India',
            state: 'West Bengal',
            district: 'South 24 Parganas',
            coordinates: '22.2587° N, 88.3639° E',
            nearestCity: 'Kolkata',
            area: 50,
            species: 'Rhizophora mucronata, Avicennia marina',
            plantingDensity: 2500,
            expectedCredits: 2000,
            projectDuration: 5,
            soilType: 'muddy',
            waterSource: 'tidal',
            climateZone: 'tropical',
            restorationMethod: 'nursery-transplant',
            totalBudget: 5000000,
            startDate: new Date('2024-03-01'),
            completionDate: new Date('2029-02-28'),
            status: 'pending',
            milestones: [
                { title: 'Site Survey', description: 'Complete initial site assessment', targetDate: new Date('2024-02-15'), status: 'completed', completedDate: new Date('2024-02-10') },
                { title: 'Seedling Preparation', description: 'Prepare mangrove seedlings', targetDate: new Date('2024-03-01'), status: 'in-progress' },
                { title: 'Plantation Phase 1', description: 'Plant first 25 hectares', targetDate: new Date('2024-04-15'), status: 'pending' }
            ],
            documents: [
                { name: 'Land Certificate', type: 'land', filename: 'land_cert.pdf', path: '/uploads/land_cert.pdf' },
                { name: 'Environmental Report', type: 'report', filename: 'env_report.pdf', path: '/uploads/env_report.pdf' }
            ],
            gallery: [
                { title: 'Site Before Restoration', filename: 'before1.jpg', path: '/uploads/before1.jpg' },
                { title: 'Seedling Nursery', filename: 'nursery1.jpg', path: '/uploads/nursery1.jpg' }
            ]
        });

        const project2 = new Project({
            name: 'Tamil Nadu Coastal Afforestation',
            description: 'Coastal plantation project protecting shoreline communities',
            projectType: 'coastal',
            developer: developer._id,
            location: 'Tamil Nadu, India',
            state: 'Tamil Nadu',
            district: 'Cuddalore',
            coordinates: '11.1271° N, 78.6569° E',
            nearestCity: 'Chennai',
            area: 30,
            species: 'Casuarina equisetifolia',
            plantingDensity: 2000,
            expectedCredits: 1200,
            projectDuration: 3,
            soilType: 'sandy',
            waterSource: 'brackish',
            climateZone: 'tropical',
            restorationMethod: 'direct-seeding',
            totalBudget: 3000000,
            startDate: new Date('2023-12-01'),
            completionDate: new Date('2026-11-30'),
            status: 'approved',
            creditsIssued: 1200,
            verifiedBy: admin._id,
            verificationDate: new Date(),
            milestones: [
                { title: 'Site Preparation', description: 'Clear and prepare planting area', targetDate: new Date('2023-12-01'), status: 'completed', completedDate: new Date('2023-11-28') },
                { title: 'Tree Plantation', description: 'Plant Casuarina trees', targetDate: new Date('2024-01-15'), status: 'completed', completedDate: new Date('2024-01-12') },
                { title: 'Monitoring Setup', description: 'Install monitoring equipment', targetDate: new Date('2024-02-01'), status: 'completed', completedDate: new Date('2024-01-30') }
            ],
            documents: [
                { name: 'Completion Certificate', type: 'certificate', filename: 'completion_cert.pdf', path: '/uploads/completion_cert.pdf' },
                { name: 'Drone Survey', type: 'drone', filename: 'drone_survey.pdf', path: '/uploads/drone_survey.pdf' }
            ],
            gallery: [
                { title: 'Plantation Complete', filename: 'complete1.jpg', path: '/uploads/complete1.jpg' },
                { title: 'Aerial View', filename: 'aerial1.jpg', path: '/uploads/aerial1.jpg' },
                { title: 'Growth Progress', filename: 'growth1.jpg', path: '/uploads/growth1.jpg' }
            ]
        });

        await project1.save();
        await project2.save();

        console.log('Demo data seeded successfully!');
        console.log('Login credentials:');
        console.log('Admin: admin@nccr.gov.in / anything');
        console.log('Developer: ngo@example.com / anything');
        console.log('Buyer: buyer@company.com / anything');

        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

seedData();