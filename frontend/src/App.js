import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import BondContract from "./BondContract.json";
import BLKToken from "./BLKToken.json";

const BOND_CONTRACT_ADDRESS = "0x68B1D87F95878fE05B998F19b66F4baba5De1aed";
const BLK_TOKEN_ADDRESS = "0x9A9f2CCfdE556A7E9Ff0848998Aa4a0CFD8863AE";

function App() {
  const [account, setAccount] = useState("");
  const [bonds, setBonds] = useState([]);
  const [bondContract, setBondContract] = useState(null);
  const [blkContract, setBlkContract] = useState(null);
  const [blkBalance, setBlkBalance] = useState("0");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fields for creating new bonds
  const [bondName, setBondName] = useState("");
  const [faceValue, setFaceValue] = useState("");
  const [maturityDate, setMaturityDate] = useState("");
  const [couponRate, setCouponRate] = useState("");
  const [isCallable, setIsCallable] = useState(false);

  // 🦊 Connect MetaMask
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const connectedAccount = accounts[0];
      setAccount(connectedAccount);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const bond = new ethers.Contract(BOND_CONTRACT_ADDRESS, BondContract.abi, signer);
      const blk = new ethers.Contract(BLK_TOKEN_ADDRESS, BLKToken.abi, signer);

      setBondContract(bond);
      setBlkContract(blk);

      // Load initial BLK balance
      const balance = await blk.balanceOf(connectedAccount);
      setBlkBalance(ethers.formatEther(balance));
    } catch (err) {
      console.error("Error connecting wallet:", err);
      setError("Failed to connect wallet. Please try again.");
      alert("Failed to connect wallet. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 💰 Load BLK balance
  const loadBlkBalance = useCallback(async () => {
    if (!blkContract || !account) return;
    try {
      const balance = await blkContract.balanceOf(account);
      setBlkBalance(ethers.formatEther(balance));
    } catch (err) {
      console.error("Error loading BLK balance:", err);
    }
  }, [blkContract, account]);

  // 🔄 Load all bonds
  const loadBonds = useCallback(async () => {
    if (!bondContract) return;

    try {
      setLoading(true);
      const count = await bondContract.getBondCount();
      const bondList = [];

      for (let i = 0; i < Number(count); i++) {
        const b = await bondContract.getBondDetails(i);
        bondList.push({
          id: i,
          name: b[0],
          value: b[1].toString(),
          issuer: b[2],
          owner: b[3],
          isRedeemed: b[4],
          paused: b[5],
          // placeholder frontend metadata
          maturityDate: "2026-01-01",
          couponRate: "5",
          isCallable: false,
        });
      }
      setBonds(bondList);
    } catch (err) {
      console.error("Error loading bonds:", err);
      setError("Failed to load bonds. Check console for details.");
      alert("Failed to load bonds. Check console for details.");
    } finally {
      setLoading(false);
    }
  }, [bondContract]);

  // 💰 Redeem bond — auto-mints BLK tokens
  const redeemBond = async (id) => {
    if (!bondContract || !blkContract || !account) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const bond = await bondContract.getBondDetails(id);
      const value = bond[1];

      // Redeem bond
      const tx = await bondContract.redeemBond(id);
      await tx.wait();

      // Mint BLK tokens equal to bond value
      const mintTx = await blkContract.mint(account, value);
      await mintTx.wait();

      alert(`Bond redeemed! You received ${ethers.formatEther(value)} BLK tokens.`);
      await loadBonds();
      await loadBlkBalance();
    } catch (err) {
      console.error(err);
      const errorMsg = err.reason || err.message || "Failed to redeem bond.";
      setError(errorMsg);
      alert(`Failed to redeem bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // 🔁 Transfer bond
  const transferBond = async (id) => {
    if (!bondContract) {
      alert("Please connect your wallet first.");
      return;
    }

    const newOwner = prompt("Enter new owner address:");
    if (!newOwner) return;

    // Validate address
    if (!ethers.isAddress(newOwner)) {
      alert("Invalid Ethereum address. Please enter a valid address.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const tx = await bondContract.transferBond(id, newOwner);
      await tx.wait();
      alert("Bond transferred successfully!");
      await loadBonds();
    } catch (err) {
      console.error(err);
      const errorMsg = err.reason || err.message || "Failed to transfer bond.";
      setError(errorMsg);
      alert(`Failed to transfer bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // ⏸️ Pause bond
  const pauseBond = async (id) => {
    if (!bondContract) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const tx = await bondContract.pauseBond(id);
      await tx.wait();
      alert("Bond paused!");
      await loadBonds();
    } catch (err) {
      console.error(err);
      const errorMsg = err.reason || err.message || "Failed to pause bond.";
      setError(errorMsg);
      alert(`Failed to pause bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // ▶️ Resume bond
  const resumeBond = async (id) => {
    if (!bondContract) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const tx = await bondContract.resumeBond(id);
      await tx.wait();
      alert("Bond resumed!");
      await loadBonds();
    } catch (err) {
      console.error(err);
      const errorMsg = err.reason || err.message || "Failed to resume bond.";
      setError(errorMsg);
      alert(`Failed to resume bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // 🆕 Create a new bond (frontend stores metadata)
  const createBond = async () => {
    if (!bondContract || !bondName || !faceValue) {
      alert("Please fill out all required fields.");
      return;
    }

    // Validate face value
    const faceValueNum = parseFloat(faceValue);
    if (isNaN(faceValueNum) || faceValueNum <= 0) {
      alert("Please enter a valid positive face value.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      // Convert face value to wei (assuming face value is in ether)
      const faceValueWei = ethers.parseEther(faceValue);
      const tx = await bondContract.createBond(bondName, faceValueWei);
      await tx.wait();

      alert("New bond created!");
      // Reload bonds from contract to get the actual data
      await loadBonds();
      
      // Clear form
      setBondName("");
      setFaceValue("");
      setMaturityDate("");
      setCouponRate("");
      setIsCallable(false);
    } catch (error) {
      console.error(error);
      const errorMsg = error.reason || error.message || "Failed to create bond.";
      setError(errorMsg);
      alert(`Failed to create bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // 💎 Convert bond to BLK tokens (alternative to redeem)
  const convertToBLK = async (id) => {
    if (!bondContract || !blkContract || !account) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const bond = await bondContract.getBondDetails(id);
      
      if (bond[4]) { // isRedeemed
        alert("This bond has already been redeemed.");
        return;
      }

      const value = bond[1];

      // Redeem bond first
      const redeemTx = await bondContract.redeemBond(id);
      await redeemTx.wait();

      // Mint BLK tokens equal to bond value
      const mintTx = await blkContract.mint(account, value);
      await mintTx.wait();

      alert(`Bond converted! You received ${ethers.formatEther(value)} BLK tokens.`);
      await loadBonds();
      await loadBlkBalance();
    } catch (err) {
      console.error(err);
      const errorMsg = err.reason || err.message || "Failed to convert bond to BLK.";
      setError(errorMsg);
      alert(`Failed to convert bond: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle account changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setAccount("");
        setBondContract(null);
        setBlkContract(null);
        setBlkBalance("0");
        setBonds([]);
      } else if (accounts[0] !== account) {
        setAccount(accounts[0]);
        // Reconnect contracts with new account
        const provider = new ethers.BrowserProvider(window.ethereum);
        provider.getSigner().then((signer) => {
          const bond = new ethers.Contract(BOND_CONTRACT_ADDRESS, BondContract.abi, signer);
          const blk = new ethers.Contract(BLK_TOKEN_ADDRESS, BLKToken.abi, signer);
          setBondContract(bond);
          setBlkContract(blk);
        });
      }
    };

    const handleChainChanged = () => {
      // Reload page on network change
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [account]);

  useEffect(() => {
    if (bondContract) loadBonds();
    if (blkContract && account) loadBlkBalance();
  }, [bondContract, blkContract, account, loadBonds, loadBlkBalance]);

  return (
    <div style={{ padding: "2rem", fontFamily: "Arial" }}>
      <h1>💎 BondLink Platform</h1>
      {error && (
        <div style={{ padding: "10px", backgroundColor: "#ffebee", color: "#c62828", borderRadius: "5px", marginBottom: "1rem" }}>
          ⚠️ {error}
        </div>
      )}
      {!account ? (
        <button onClick={connectWallet} disabled={loading}>
          {loading ? "Connecting..." : "Connect MetaMask"}
        </button>
      ) : (
        <>
          <p>Connected Wallet: {account}</p>
          <p>💰 BLK Token Balance: {blkBalance} BLK</p>
        </>
      )}

      <hr />
      <h2>🪙 Create a New Bond</h2>
      <div style={{ marginBottom: "1rem" }}>
        <input
          type="text"
          placeholder="Bond Name"
          value={bondName}
          onChange={(e) => setBondName(e.target.value)}
          disabled={loading || !account}
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          type="number"
          placeholder="Face Value"
          value={faceValue}
          onChange={(e) => setFaceValue(e.target.value)}
          disabled={loading || !account}
          min="0"
          step="0.0001"
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          type="date"
          value={maturityDate}
          onChange={(e) => setMaturityDate(e.target.value)}
          disabled={loading || !account}
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <input
          type="number"
          placeholder="Coupon Rate (%)"
          value={couponRate}
          onChange={(e) => setCouponRate(e.target.value)}
          disabled={loading || !account}
          min="0"
          max="100"
          step="0.01"
          style={{ marginRight: "10px", padding: "5px" }}
        />
        <label>
          Callable:
          <input
            type="checkbox"
            checked={isCallable}
            onChange={(e) => setIsCallable(e.target.checked)}
            disabled={loading || !account}
            style={{ marginLeft: "5px" }}
          />
        </label>
        <button 
          onClick={createBond} 
          disabled={loading || !account}
          style={{ marginLeft: "10px", padding: "5px 10px" }}
        >
          {loading ? "Creating..." : "+ Create Bond"}
        </button>
      </div>

      <button onClick={loadBonds} disabled={loading || !account}>
        {loading ? "Loading..." : "🔄 Refresh Bonds"}
      </button>

      {loading && bonds.length === 0 && (
        <p style={{ marginTop: "1rem" }}>Loading bonds...</p>
      )}

      <div style={{ marginTop: "2rem" }}>
        {bonds.length === 0 && !loading ? (
          <p>No active bonds found. Try refreshing.</p>
        ) : (
          bonds.map((bond) => (
            <div
              key={bond.id}
              style={{
                border: "1px solid #ccc",
                borderRadius: "10px",
                padding: "1rem",
                marginBottom: "1rem",
                backgroundColor: bond.paused ? "#fff3cd" : bond.isRedeemed ? "#d4edda" : "#fff",
              }}
            >
              <h3>{bond.name}</h3>
              <p>Face Value: {ethers.formatEther(bond.value)} ETH</p>
              <p>Maturity Date: {bond.maturityDate}</p>
              <p>Coupon Rate: {bond.couponRate}%</p>
              <p>Callable: {bond.isCallable ? "Yes" : "No"}</p>
              <p>Issuer: {bond.issuer}</p>
              <p>Owner: {bond.owner}</p>
              <p>Redeemed: {bond.isRedeemed ? "✅ Yes" : "❌ No"}</p>
              <p>Status: {bond.paused ? "⏸️ Paused" : "▶️ Active"}</p>

              <div style={{ marginTop: "10px" }}>
                <button 
                  onClick={() => redeemBond(bond.id)} 
                  disabled={loading || bond.isRedeemed || bond.paused}
                  style={{ marginRight: "5px", padding: "5px 10px" }}
                >
                  Redeem
                </button>
                <button 
                  onClick={() => transferBond(bond.id)} 
                  disabled={loading || bond.isRedeemed}
                  style={{ marginRight: "5px", padding: "5px 10px" }}
                >
                  Transfer
                </button>
                <button 
                  onClick={() => pauseBond(bond.id)} 
                  disabled={loading || bond.paused || bond.isRedeemed}
                  style={{ marginRight: "5px", padding: "5px 10px" }}
                >
                  Pause
                </button>
                <button 
                  onClick={() => resumeBond(bond.id)} 
                  disabled={loading || !bond.paused || bond.isRedeemed}
                  style={{ marginRight: "5px", padding: "5px 10px" }}
                >
                  Resume
                </button>
                <button 
                  onClick={() => convertToBLK(bond.id)} 
                  disabled={loading || bond.isRedeemed || bond.paused}
                  style={{ padding: "5px 10px" }}
                >
                  Convert to BLK
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;
