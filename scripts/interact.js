const { ethers } = require("hardhat");

async function main() {
  console.log("\n==================== BondContract Interaction ====================\n");


  const network = await ethers.provider.getNetwork();
  console.log(`Connected to network: ${network.name || "localhost"}\n`);


  const [issuer, newOwner, randomUser] = await ethers.getSigners();
  console.log("Issuer Address:  ", issuer.address);
  console.log("New Owner Address:", newOwner.address);
  console.log("Random User Address:", randomUser.address);
  console.log("\n==================================================================\n");


  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const BondContract = await ethers.getContractFactory("BondContract");
  const bond = BondContract.attach(contractAddress);


  let [name, value, issuerAddr, owner, isRedeemed, paused] = await Promise.all([
    bond.name(),
    bond.value(),
    bond.issuer(),
    bond.owner(),
    bond.isRedeemed(),
    bond.paused()
  ]);

  console.log(" Bond Details:");
  console.log({
    name,
    value: value.toString(),
    issuer: issuerAddr,
    owner,
    isRedeemed,
    paused
  });
  console.log("\n==================================================================\n");


  console.log(" Updating bond value to 8000...");
  try {
    const bondAsIssuer = bond.connect(issuer);
    const tx = await bondAsIssuer.updateValue(8000);
    await tx.wait();
    console.log("  Bond value updated to 8000");
  } catch (err) {
    console.error(" Update failed:", err.reason || err.message);
  }

  console.log("\n==================================================================\n");

 
  console.log(" Transferring ownership to newOwner...");
  try {
    const bondAsIssuer = bond.connect(issuer);
    const tx = await bondAsIssuer.transferBond(newOwner.address);
    await tx.wait();
    console.log("  Ownership transferred to:", newOwner.address);
  } catch (err) {
    console.error(" Transfer failed:", err.reason || err.message);
  }

  console.log("\n==================================================================\n");


  console.log(" Redeeming bond as the new owner...");
  try {
    const bondAsNewOwner = bond.connect(newOwner);
    const tx = await bondAsNewOwner.redeemBond();
    await tx.wait();
    console.log("  Bond redeemed successfully!");
  } catch (err) {
    console.error(" Redeem failed:", err.reason || err.message);
  }

  console.log("\n==================================================================\n");

  
  console.log(" Pausing bond...");
  try {
    const bondAsIssuer = bond.connect(issuer);
    const tx = await bondAsIssuer.pauseContract();
    await tx.wait();
    console.log("  Bond paused!");
  } catch (err) {
    console.error(" Pause failed:", err.reason || err.message);
  }

  console.log(" Unpausing bond...");
  try {
    const bondAsIssuer = bond.connect(issuer);
    const tx = await bondAsIssuer.resumeContract();
    await tx.wait();
    console.log("  Bond unpaused!");
  } catch (err) {
    console.error(" Unpause failed:", err.reason || err.message);
  }

  console.log("\n==================================================================\n");

  
  [name, value, issuerAddr, owner, isRedeemed, paused] = await Promise.all([
    bond.name(),
    bond.value(),
    bond.issuer(),
    bond.owner(),
    bond.isRedeemed(),
    bond.paused()
  ]);

  console.log(" Final Bond State:");
  console.log({
    name,
    value: value.toString(),
    issuer: issuerAddr,
    owner,
    isRedeemed,
    paused
  });

  console.log("\n==================== Script Complete ====================\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
