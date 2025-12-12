pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract BLKToken is ERC20, Ownable {
    constructor() ERC20("BondLink Token", "BLK") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** decimals()); // Mint 1M tokens initially
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
