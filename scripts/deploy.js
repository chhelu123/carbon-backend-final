const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
    console.log("Deploying Blue Carbon MRV contracts...");

    // Deploy CarbonCredit contract first
    const CarbonCredit = await ethers.getContractFactory("CarbonCredit");
    const carbonCredit = await CarbonCredit.deploy();
    await carbonCredit.deployed();
    console.log("CarbonCredit deployed to:", carbonCredit.address);

    // Deploy BlueCarbon contract
    const BlueCarbon = await ethers.getContractFactory("BlueCarbon");
    const blueCarbon = await BlueCarbon.deploy();
    await blueCarbon.deployed();
    console.log("BlueCarbon deployed to:", blueCarbon.address);

    // Deploy Marketplace contract
    const CarbonMarketplace = await ethers.getContractFactory("CarbonMarketplace");
    const marketplace = await CarbonMarketplace.deploy(
        carbonCredit.address,
        "0xA02f6adc7926efeBBd59Fd43A84b4C0B9c5a5fcE" // USDT on Amoy testnet
    );
    await marketplace.deployed();
    console.log("CarbonMarketplace deployed to:", marketplace.address);

    // Add marketplace as minter
    await carbonCredit.addMinter(marketplace.address);
    console.log("Marketplace added as minter");

    // Save addresses to file
    const addresses = {
        BlueCarbon: blueCarbon.address,
        CarbonCredit: carbonCredit.address,
        CarbonMarketplace: marketplace.address,
        USDT: "0xA02f6adc7926efeBBd59Fd43A84b4C0B9c5a5fcE",
        network: "amoy"
    };
    
    fs.writeFileSync('./deployed-addresses.json', JSON.stringify(addresses, null, 2));
    console.log("Contract addresses saved to deployed-addresses.json");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });