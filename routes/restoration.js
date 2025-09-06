const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const web3Service = require('../blockchain/web3Service');

// Submit restoration project
router.post('/submit', async (req, res) => {
    console.log('=== PROJECT SUBMISSION STARTED ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    try {
        
        // Extract required fields
        const {
            name, description, projectType = 'mangrove',
            location, state, district, coordinates, nearestCity,
            area, species, plantingDensity, expectedCredits, projectDuration,
            soilType, waterSource, climateZone, biodiversityImpact,
            restorationMethod, monitoringPlan, maintenancePlan,
            communityInvolvement, localPartners, governmentApprovals,
            totalBudget, fundingSources, startDate, completionDate,
            challenges, sustainabilityMeasures, previousExperience,
            milestones, developerId
        } = req.body;
        
        const project = new Project({
            name, description, projectType,
            location: location || `${district}, ${state}`, state, district, coordinates, nearestCity,
            area: Number(area), species, plantingDensity: Number(plantingDensity),
            expectedCredits: Number(expectedCredits), projectDuration: Number(projectDuration),
            soilType, waterSource, climateZone, biodiversityImpact,
            restorationMethod, monitoringPlan, maintenancePlan,
            communityInvolvement, localPartners, governmentApprovals,
            totalBudget: Number(totalBudget), fundingSources,
            startDate: startDate ? new Date(startDate) : undefined,
            completionDate: completionDate ? new Date(completionDate) : undefined,
            challenges, sustainabilityMeasures, previousExperience,
            milestones: milestones || [],
            developer: developerId
        });
        
        console.log('Creating project with data:', project);
        await project.save();
        console.log('Project saved successfully:', project._id);
        
        // Note: Blockchain registration happens only after admin approval
        
        res.json({
            success: true,
            projectId: project._id,
            message: 'Project submitted successfully'
        });
    } catch (error) {
        console.error('Project creation error:', error);
        res.status(500).json({ error: error.message, details: error.stack });
    }
});

// Get project data
router.get('/data/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id).populate('developer', 'name email');
        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.json(project);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get projects by developer
router.get('/developer/:developerId', async (req, res) => {
    try {
        console.log('Fetching projects for developer:', req.params.developerId);
        const projects = await Project.find({ developer: req.params.developerId });
        console.log('Found projects:', projects.length);
        res.json(projects);
    } catch (error) {
        console.error('Error fetching developer projects:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;