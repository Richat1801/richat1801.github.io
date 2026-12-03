// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title FixedVault
/// @notice Corrected version of VulnerableVault, applying every remediation
///         from AUDIT.md:
///           - F-01: withdraw() now follows checks-effects-interactions and
///             is protected by a reentrancy guard.
///           - F-02: setBonusRate() and emergencyDrain() are owner-only;
///             the drain is additionally capped at surplus funds so user
///             balances and the reward pool can never be swept.
///           - F-03: bonus math uses the correct basis-point denominator
///             (10_000) and the rate is capped at a sane maximum.
contract FixedVault {
    address public owner;

    /// @notice Bonus paid on withdrawals, in basis points (250 = 2.5%).
    uint256 public bonusBps;

    /// @notice Hard cap on the bonus rate: 1_000 bps = 10%.
    uint256 public constant MAX_BONUS_BPS = 1_000;

    /// @notice Amount of ETH reserved for bonus payouts.
    uint256 public rewardPool;

    /// @notice Sum of all outstanding user balances (liability tracking so
    ///         privileged functions can never touch user funds).
    uint256 public totalBalances;

    mapping(address => uint256) public balances;

    // --- Minimal reentrancy guard (OpenZeppelin ReentrancyGuard pattern) ---
    uint256 private _status;
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    modifier nonReentrant() {
        require(_status != _ENTERED, "reentrancy: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "ownable: caller is not the owner");
        _;
    }

    event Deposit(address indexed user, uint256 amount);
    event Withdraw(address indexed user, uint256 amount, uint256 bonus);
    event BonusRateUpdated(uint256 newBonusBps);
    event RewardPoolFunded(uint256 amount);
    event EmergencyDrain(address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
        bonusBps = 250; // 2.5%
        _status = _NOT_ENTERED;
    }

    receive() external payable {}

    /// @notice Deposit ETH into the vault.
    function deposit() external payable {
        require(msg.value > 0, "deposit: zero amount");
        balances[msg.sender] += msg.value;
        totalBalances += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    /// @notice Withdraw `amount` of the caller's balance, plus the loyalty
    ///         bonus if the reward pool can cover it.
    /// @dev State is updated BEFORE the external call (checks-effects-
    ///      interactions), and the function is non-reentrant, so a malicious
    ///      receiver cannot re-enter and withdraw twice.
    function withdraw(uint256 amount) external nonReentrant {
        // Checks
        require(amount > 0, "withdraw: zero amount");
        require(balances[msg.sender] >= amount, "withdraw: insufficient balance");

        uint256 bonus = calculateBonus(amount);

        // Effects — all state changes happen before any external call.
        balances[msg.sender] -= amount;
        totalBalances -= amount;
        if (bonus > 0) {
            rewardPool -= bonus;
        }

        // Interactions
        (bool sent, ) = msg.sender.call{value: amount + bonus}("");
        require(sent, "withdraw: transfer failed");

        emit Withdraw(msg.sender, amount, bonus);
    }

    /// @notice Loyalty bonus for a withdrawal of `amount` wei.
    /// @dev bonusBps is in basis points: divide by 10_000, not 100.
    function calculateBonus(uint256 amount) public view returns (uint256) {
        uint256 bonus = (amount * bonusBps) / 10_000;
        // Cap the bonus at what the reward pool can pay.
        if (bonus > rewardPool) {
            bonus = rewardPool;
        }
        return bonus;
    }

    /// @notice Fund the reward pool with ETH.
    function fundRewardPool() external payable {
        require(msg.value > 0, "fund: zero amount");
        rewardPool += msg.value;
        emit RewardPoolFunded(msg.value);
    }

    /// @notice Update the loyalty bonus rate (basis points). Owner only,
    ///         and capped at MAX_BONUS_BPS as defence in depth.
    function setBonusRate(uint256 newBonusBps) external onlyOwner {
        require(newBonusBps <= MAX_BONUS_BPS, "setBonusRate: rate too high");
        bonusBps = newBonusBps;
        emit BonusRateUpdated(newBonusBps);
    }

    /// @notice Emergency function: sweep SURPLUS ETH (funds that are neither
    ///         user balances nor reward pool — e.g. ETH sent directly to the
    ///         contract) to a recipient. Owner only.
    function emergencyDrain(address payable to) external onlyOwner {
        require(to != address(0), "drain: zero address");
        uint256 liabilities = totalBalances + rewardPool;
        uint256 balance = address(this).balance;
        require(balance > liabilities, "drain: no surplus available");
        uint256 amount = balance - liabilities;
        (bool sent, ) = to.call{value: amount}("");
        require(sent, "drain: transfer failed");
        emit EmergencyDrain(to, amount);
    }

    /// @notice Total ETH currently held by the contract.
    function totalHeld() external view returns (uint256) {
        return address(this).balance;
    }
}
