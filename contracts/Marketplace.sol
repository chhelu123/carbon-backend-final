// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface ICarbonCredit {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract Marketplace is ReentrancyGuard, Ownable {
    ICarbonCredit public carbonCredit;
    IERC20 public usdc;
    
    uint256 public marketplaceFee = 250; // 2.5%
    uint256 public constant FEE_DENOMINATOR = 10000;
    
    struct Listing {
        uint256 id;
        address seller;
        uint256 creditAmount;
        uint256 polPrice;
        uint256 usdcPrice;
        bool active;
        uint256 createdAt;
    }
    
    mapping(uint256 => Listing) public listings;
    uint256 public nextListingId = 1;
    
    event CreditListed(uint256 indexed listingId, address indexed seller, uint256 creditAmount, uint256 polPrice, uint256 usdcPrice);
    event CreditSold(uint256 indexed listingId, address indexed buyer, address indexed seller, uint256 creditAmount, string paymentMethod);
    event ListingCancelled(uint256 indexed listingId);
    
    constructor(address _carbonCredit, address _usdc) Ownable(msg.sender) {
        carbonCredit = ICarbonCredit(_carbonCredit);
        usdc = IERC20(_usdc);
    }
    
    function listCredit(uint256 _creditAmount, uint256 _polPrice, uint256 _usdcPrice) external {
        require(_creditAmount > 0, "Credit amount must be greater than 0");
        require(_polPrice > 0 || _usdcPrice > 0, "At least one price must be set");
        require(carbonCredit.balanceOf(msg.sender) >= _creditAmount, "Insufficient credit balance");
        
        carbonCredit.transferFrom(msg.sender, address(this), _creditAmount);
        
        listings[nextListingId] = Listing({
            id: nextListingId,
            seller: msg.sender,
            creditAmount: _creditAmount,
            polPrice: _polPrice,
            usdcPrice: _usdcPrice,
            active: true,
            createdAt: block.timestamp
        });
        
        emit CreditListed(nextListingId, msg.sender, _creditAmount, _polPrice, _usdcPrice);
        nextListingId++;
    }
    
    function buyWithPOL(uint256 _listingId) external payable nonReentrant {
        Listing storage listing = listings[_listingId];
        require(listing.active, "Listing not active");
        require(listing.polPrice > 0, "POL payment not accepted for this listing");
        
        // Calculate total price: price per credit * number of credits
        uint256 totalPrice = listing.polPrice * listing.creditAmount;
        require(msg.value >= totalPrice, "Insufficient POL sent");
        
        listing.active = false;
        
        uint256 fee = (totalPrice * marketplaceFee) / FEE_DENOMINATOR;
        uint256 sellerAmount = totalPrice - fee;
        
        carbonCredit.transfer(msg.sender, listing.creditAmount);
        payable(listing.seller).transfer(sellerAmount);
        
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }
        
        emit CreditSold(_listingId, msg.sender, listing.seller, listing.creditAmount, "POL");
    }
    
    function buyWithUSDC(uint256 _listingId) external nonReentrant {
        Listing storage listing = listings[_listingId];
        require(listing.active, "Listing not active");
        require(listing.usdcPrice > 0, "USDC payment not accepted for this listing");
        
        listing.active = false;
        
        // Calculate total price: price per credit * number of credits
        uint256 totalPrice = listing.usdcPrice * listing.creditAmount;
        uint256 fee = (totalPrice * marketplaceFee) / FEE_DENOMINATOR;
        uint256 sellerAmount = totalPrice - fee;
        
        usdc.transferFrom(msg.sender, listing.seller, sellerAmount);
        usdc.transferFrom(msg.sender, address(this), fee);
        
        carbonCredit.transfer(msg.sender, listing.creditAmount);
        
        emit CreditSold(_listingId, msg.sender, listing.seller, listing.creditAmount, "USDC");
    }
    
    function cancelListing(uint256 _listingId) external {
        Listing storage listing = listings[_listingId];
        require(listing.seller == msg.sender, "Only seller can cancel");
        require(listing.active, "Listing not active");
        
        listing.active = false;
        carbonCredit.transfer(msg.sender, listing.creditAmount);
        
        emit ListingCancelled(_listingId);
    }
    
    function getActiveListing(uint256 _listingId) external view returns (Listing memory) {
        return listings[_listingId];
    }
    
    function withdrawFees() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
        usdc.transfer(owner(), usdc.balanceOf(address(this)));
    }
    
    function setMarketplaceFee(uint256 _fee) external onlyOwner {
        require(_fee <= 1000, "Fee cannot exceed 10%");
        marketplaceFee = _fee;
    }
}