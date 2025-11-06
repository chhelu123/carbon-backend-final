const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying Marketplace with account:", deployer.address);

  // Read existing deployed addresses
  const deployedAddresses = JSON.parse(fs.readFileSync("deployed-addresses.json", "utf8"));
  
  // USDC contract address on Polygon Amoy testnet
  const USDC_ADDRESS = "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582"; // Polygon Amoy USDC
  
  const Marketplace = await ethers.getContractFactory("Marketplace");
  const marketplace = await Marketplace.deploy(
    deployedAddresses.CarbonCredit,
    USDC_ADDRESS
  );

  await marketplace.deployed();
  console.log("Marketplace deployed to:", marketplace.address);

  // Update deployed addresses
  deployedAddresses.Marketplace = marketplace.address;
  deployedAddresses.USDC = USDC_ADDRESS;
  
  fs.writeFileSync("deployed-addresses.json", JSON.stringify(deployedAddresses, null, 2));
  console.log("Updated deployed-addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });