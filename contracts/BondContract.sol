pragma solidity ^0.8.0;

contract BondContract {
    struct Bond {
        string name;
        uint256 value;
        uint256 maturityDate;
        uint256 couponRate;
        bool callable;
        address issuer;
        address owner;
        bool isRedeemed;
        bool paused;
    }

    Bond[] public bonds;
    address public platformOwner;

    event BondCreated(uint256 bondId, string name, uint256 value, uint256 maturity, uint256 rate, bool callable, address indexed issuer);
    event BondRedeemed(uint256 bondId, address indexed owner, uint256 value);
    event BondPaused(uint256 bondId);
    event BondResumed(uint256 bondId);
    event BondTransferred(uint256 bondId, address indexed from, address indexed to);

    modifier onlyBondOwner(uint256 _bondId) {
        require(msg.sender == bonds[_bondId].owner, "Not bond owner");
        _;
    }

    constructor() {
        platformOwner = msg.sender;
    }

    function createBond(
        string memory _name,
        uint256 _value,
        uint256 _maturityDate,
        uint256 _couponRate,
        bool _callable
    ) public {
        bonds.push(Bond({
            name: _name,
            value: _value,
            maturityDate: _maturityDate,
            couponRate: _couponRate,
            callable: _callable,
            issuer: msg.sender,
            owner: msg.sender,
            isRedeemed: false,
            paused: false
        }));

        emit BondCreated(bonds.length - 1, _name, _value, _maturityDate, _couponRate, _callable, msg.sender);
    }

    function getBondDetails(uint256 _bondId)
        public
        view
        returns (
            string memory,
            uint256,
            uint256,
            uint256,
            bool,
            address,
            address,
            bool,
            bool
        )
    {
        Bond memory b = bonds[_bondId];
        return (
            b.name,
            b.value,
            b.maturityDate,
            b.couponRate,
            b.callable,
            b.issuer,
            b.owner,
            b.isRedeemed,
            b.paused
        );
    }

    function redeemBond(uint256 _bondId) public onlyBondOwner(_bondId) {
        Bond storage b = bonds[_bondId];
        require(!b.isRedeemed, "Already redeemed");
        require(block.timestamp >= b.maturityDate, "Bond not matured yet");
        b.isRedeemed = true;
        emit BondRedeemed(_bondId, msg.sender, b.value);
    }

    function transferBond(uint256 _bondId, address newOwner) public onlyBondOwner(_bondId) {
        Bond storage b = bonds[_bondId];
        require(!b.isRedeemed, "Bond redeemed");
        b.owner = newOwner;
        emit BondTransferred(_bondId, msg.sender, newOwner);
    }

    function pauseBond(uint256 _bondId) public onlyBondOwner(_bondId) {
        bonds[_bondId].paused = true;
        emit BondPaused(_bondId);
    }

    function resumeBond(uint256 _bondId) public onlyBondOwner(_bondId) {
        bonds[_bondId].paused = false;
        emit BondResumed(_bondId);
    }

    function getBondCount() public view returns (uint256) {
        return bonds.length;
    }
}
