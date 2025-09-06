// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract BlueCarbon {
    struct Project {
        string projectId;
        address developer;
        string ipfsHash;
        uint256 area;
        uint256 timestamp;
        bool verified;
        uint256 carbonCredits;
        address verifiedBy;
    }
    
    mapping(string => Project) public projects;
    mapping(address => bool) public verifiers;
    mapping(address => string[]) public developerProjects;
    
    address public admin;
    string[] public allProjects;
    
    event ProjectRegistered(string projectId, address developer, string ipfsHash);
    event ProjectVerified(string projectId, uint256 credits, address verifier);
    
    constructor() {
        admin = msg.sender;
        verifiers[msg.sender] = true;
    }
    
    function registerProject(
        string memory _projectId,
        string memory _ipfsHash,
        uint256 _area
    ) external {
        require(bytes(projects[_projectId].projectId).length == 0, "Project already exists");
        
        projects[_projectId] = Project({
            projectId: _projectId,
            developer: msg.sender,
            ipfsHash: _ipfsHash,
            area: _area,
            timestamp: block.timestamp,
            verified: false,
            carbonCredits: 0,
            verifiedBy: address(0)
        });
        
        developerProjects[msg.sender].push(_projectId);
        allProjects.push(_projectId);
        
        emit ProjectRegistered(_projectId, msg.sender, _ipfsHash);
    }
    
    function verifyProject(string memory _projectId, uint256 _credits) external {
        require(verifiers[msg.sender], "Not authorized verifier");
        require(bytes(projects[_projectId].projectId).length > 0, "Project does not exist");
        require(!projects[_projectId].verified, "Already verified");
        
        projects[_projectId].verified = true;
        projects[_projectId].carbonCredits = _credits;
        projects[_projectId].verifiedBy = msg.sender;
        
        emit ProjectVerified(_projectId, _credits, msg.sender);
    }
    
    function getProject(string memory _projectId) external view returns (Project memory) {
        return projects[_projectId];
    }
    
    function getDeveloperProjects(address _developer) external view returns (string[] memory) {
        return developerProjects[_developer];
    }
    
    function addVerifier(address _verifier) external {
        require(msg.sender == admin, "Only admin");
        verifiers[_verifier] = true;
    }
    
    function getAllProjects() external view returns (string[] memory) {
        return allProjects;
    }
}