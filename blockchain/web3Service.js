const { ethers } = require('ethers');
const fs = require('fs');

class Web3Service {
    constructor() {
        this.provider = new ethers.providers.JsonRpcProvider(process.env.BLOCKCHAIN_URL);
        this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
        
        // Load contract addresses
        try {
            const addresses = JSON.parse(fs.readFileSync('./deployed-addresses.json', 'utf8'));
            this.blueCarbonAddress = addresses.BlueCarbon;
            this.carbonCreditAddress = addresses.CarbonCredit;
            this.marketplaceAddress = addresses.CarbonMarketplace;
        } catch (error) {
            console.log('Contract addresses not found. Deploy contracts first.');
        }
        
        // Load contract ABIs
        this.blueCarbonABI = this.loadABI('./artifacts/contracts/BlueCarbon.sol/BlueCarbon.json');
        this.carbonCreditABI = this.loadABI('./artifacts/contracts/CarbonCredit.sol/CarbonCredit.json');
        this.marketplaceABI = this.loadABI('./artifacts/contracts/CarbonMarketplace.sol/CarbonMarketplace.json');
    }
    
    loadABI(path) {
        try {
            const artifact = JSON.parse(fs.readFileSync(path, 'utf8'));
            return artifact.abi;
        } catch (error) {
            console.log(`ABI not found at ${path}. Compile contracts first.`);
            return [];
        }
    }
    
    getBlueCarbonContract() {
        if (!this.blueCarbonAddress || !this.blueCarbonABI.length) return null;
        return new ethers.Contract(this.blueCarbonAddress, this.blueCarbonABI, this.wallet);
    }
    
    getCarbonCreditContract() {
        if (!this.carbonCreditAddress || !this.carbonCreditABI.length) return null;
        return new ethers.Contract(this.carbonCreditAddress, this.carbonCreditABI, this.wallet);
    }
    
    getMarketplaceContract() {
        if (!this.marketplaceAddress || !this.marketplaceABI.length) return null;
        return new ethers.Contract(this.marketplaceAddress, this.marketplaceABI, this.wallet);
    }
    
    async registerProject(projectId, ipfsHash, area) {
        try {
            const contract = this.getBlueCarbonContract();
            if (!contract) throw new Error('Contract not available');
            
            const tx = await contract.registerProject(projectId, ipfsHash, area, {
                gasPrice: ethers.utils.parseUnits('50', 'gwei'),
                gasLimit: 500000
            });
            await tx.wait();
            return tx.hash;
        } catch (error) {
            console.error('Blockchain registration error:', error);
            throw error;
        }
    }
    
    async verifyProject(projectId, credits, developerWallet) {
        try {
            const contract = this.getBlueCarbonContract();
            if (!contract) throw new Error('Contract not available');
            
            // Verify project on BlueCarbon contract
            const tx = await contract.verifyProject(projectId, credits, {
                gasPrice: ethers.utils.parseUnits('50', 'gwei'),
                gasLimit: 300000
            });
            await tx.wait();
            
            // Mint BCC tokens to developer's wallet
            if (developerWallet) {
                await this.mintCredits(developerWallet, credits, projectId);
                console.log(`Minted ${credits} BCC tokens to ${developerWallet}`);
            }
            
            return tx.hash;
        } catch (error) {
            console.error('Blockchain verification error:', error);
            throw error;
        }
    }
    
    async mintCredits(to, amount, projectId) {
        try {
            const contract = this.getCarbonCreditContract();
            if (!contract) throw new Error('Contract not available');
            
            const tx = await contract.mint(to, amount, projectId, {
                gasPrice: ethers.utils.parseUnits('50', 'gwei'),
                gasLimit: 200000
            });
            await tx.wait();
            return tx.hash;
        } catch (error) {
            console.error('Credit minting error:', error);
            throw error;
        }
    }
    
    async getCreditBalance(address) {
        try {
            const contract = this.getCarbonCreditContract();
            if (!contract) return 0;
            
            const balance = await contract.balanceOf(address);
            return balance.toString();
        } catch (error) {
            console.error('Balance check error:', error);
            return 0;
        }
    }
    
    async retireCredits(amount) {
        try {
            const contract = this.getCarbonCreditContract();
            if (!contract) throw new Error('Contract not available');
            
            const tx = await contract.retire(amount);
            await tx.wait();
            return tx.hash;
        } catch (error) {
            console.error('Credit retirement error:', error);
            throw error;
        }
    }
}

module.exports = new Web3Service();