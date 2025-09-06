// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract CarbonMarketplace is Ownable, ReentrancyGuard {
    IERC20 public carbonToken;
    IERC20 public usdtToken;
    
    struct Listing {
        address seller;
        uint256 amount;
        uint256 pricePerCredit; // Price in USDT (6 decimals)
        bool active;
    }
    
    mapping(uint256 => Listing) public listings;
    uint256 public nextListingId = 1;
    
    event CreditListed(uint256 indexed listingId, address indexed seller, uint256 amount, uint256 pricePerCredit);
    event CreditSold(uint256 indexed listingId, address indexed buyer, address indexed seller, uint256 amount, uint256 totalPrice);
    event ListingCancelled(uint256 indexed listingId);
    
    constructor(address _carbonToken, address _usdtToken) Ownable(msg.sender) {
        carbonToken = IERC20(_carbonToken);
        usdtToken = IERC20(_usdtToken);
    }
    
    function listCredits(uint256 _amount, uint256 _pricePerCredit) external {
        require(_amount > 0, "Amount must be greater than 0");
        require(_pricePerCredit > 0, "Price must be greater than 0");
        require(carbonToken.balanceOf(msg.sender) >= _amount, "Insufficient carbon credits");
        
        // Transfer credits to marketplace contract
        carbonToken.transferFrom(msg.sender, address(this), _amount);
        
        listings[nextListingId] = Listing({
            seller: msg.sender,
            amount: _amount,
            pricePerCredit: _pricePerCredit,
            active: true
        });
        
        emit CreditListed(nextListingId, msg.sender, _amount, _pricePerCredit);
        nextListingId++;
    }
    
    function buyCredits(uint256 _listingId, uint256 _amount) external nonReentrant {
        Listing storage listing = listings[_listingId];
        require(listing.active, "Listing not active");
        require(_amount > 0 && _amount <= listing.amount, "Invalid amount");
        
        uint256 totalPrice = _amount * listing.pricePerCredit;
        require(usdtToken.balanceOf(msg.sender) >= totalPrice, "Insufficient USDT balance");
        
        // Transfer USDT from buyer to seller
        usdtToken.transferFrom(msg.sender, listing.seller, totalPrice);
        
        // Transfer carbon credits from marketplace to buyer
        carbonToken.transfer(msg.sender, _amount);
        
        // Update listing
        listing.amount -= _amount;
        if (listing.amount == 0) {
            listing.active = false;
        }
        
        emit CreditSold(_listingId, msg.sender, listing.seller, _amount, totalPrice);
    }
    
    function cancelListing(uint256 _listingId) external {
        Listing storage listing = listings[_listingId];
        require(listing.seller == msg.sender, "Not the seller");
        require(listing.active, "Listing not active");
        
        // Return credits to seller
        carbonToken.transfer(listing.seller, listing.amount);
        listing.active = false;
        
        emit ListingCancelled(_listingId);
    }
    
    function getActiveListing(uint256 _listingId) external view returns (Listing memory) {
        return listings[_listingId];
    }
}