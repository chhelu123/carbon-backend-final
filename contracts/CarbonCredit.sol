// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CarbonCredit is ERC20, Ownable {
    mapping(address => bool) public minters;
    mapping(address => uint256) public retiredCredits;
    
    uint256 public totalRetired;
    
    event CreditsMinted(address to, uint256 amount, string projectId);
    event CreditsRetired(address by, uint256 amount);
    
    constructor() ERC20("Blue Carbon Credit", "BCC") Ownable(msg.sender) {
        minters[msg.sender] = true;
    }
    
    function mint(address _to, uint256 _amount, string memory _projectId) external {
        require(minters[msg.sender], "Not authorized to mint");
        _mint(_to, _amount);
        emit CreditsMinted(_to, _amount, _projectId);
    }
    
    function retire(uint256 _amount) external {
        require(balanceOf(msg.sender) >= _amount, "Insufficient balance");
        
        _burn(msg.sender, _amount);
        retiredCredits[msg.sender] += _amount;
        totalRetired += _amount;
        
        emit CreditsRetired(msg.sender, _amount);
    }
    
    function addMinter(address _minter) external onlyOwner {
        minters[_minter] = true;
    }
    
    function removeMinter(address _minter) external onlyOwner {
        minters[_minter] = false;
    }
    
    function getRetiredCredits(address _user) external view returns (uint256) {
        return retiredCredits[_user];
    }
    
    function decimals() public pure override returns (uint8) {
        return 0; // Carbon credits are whole numbers
    }
}