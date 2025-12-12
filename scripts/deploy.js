const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);


  const BLKToken = await ethers.getContractFactory("BLKToken");
  const blkToken = await BLKToken.deploy();
  await blkToken.deployed(); 
  console.log("BLKToken deployed to:", blkToken.address);


  const BondContract = await ethers.getContractFactory("BondContract");
  const bondContract = await BondContract.deploy();
  await bondContract.deployed();
  console.log("BondContract deployed to:", bondContract.address);


  console.log("Creating sample bonds...");
  const now = Math.floor(Date.now() / 1000);
  await bondContract.createBond("6-Month Bond", 5000, now + 180 * 24 * 60 * 60, 5, false);
  await bondContract.createBond("12-Month Bond", 10000, now + 365 * 24 * 60 * 60, 7, true);
  console.log("Sample bonds created successfully! (2 bonds total)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
