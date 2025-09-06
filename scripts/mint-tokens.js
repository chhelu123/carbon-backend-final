const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
    console.log("Minting BCC tokens manually...");

    // Load deployed addresses
    const addresses = JSON.parse(fs.readFileSync('./deployed-addresses.json', 'utf8'));
    
    // Get contract
    const CarbonCredit = await ethers.getContractFactory("CarbonCredit");
    const carbonCredit = CarbonCredit.attach(addresses.CarbonCredit);
    
    // Mint parameters
    const recipientAddress = "0x980d2668be7955687E1e3333AfBb2aD33B2b2Ee8"; // Recipient wallet address
    const amount = 1000; // Number of tokens to mint
    const projectId = "mint-large-batch";
    
    console.log(`Minting ${amount} BCC tokens to ${recipientAddress}...`);
    
    try {
        const tx = await carbonCredit.mint(recipientAddress, amount, projectId, {
            gasPrice: ethers.utils.parseUnits('50', 'gwei'),
            gasLimit: 200000
        });
        
        console.log("Transaction hash:", tx.hash);
        console.log("Waiting for confirmation...");
        
        await tx.wait();
        
        console.log("✅ Tokens minted successfully!");
        console.log(`${amount} BCC tokens sent to ${recipientAddress}`);
        
        // Check balance
        const balance = await carbonCredit.balanceOf(recipientAddress);
        console.log(`New balance: ${balance} BCC`);
        
    } catch (error) {
        console.error("❌ Minting failed:", error.message);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });