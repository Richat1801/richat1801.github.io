// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title VulnerableVault
/// @notice A simple ETH savings vault. Users deposit ETH, earn a small
///         loyalty bonus on withdrawal paid from the vault's reward pool,
///         and can withdraw at any time. The contract owner can adjust the
///         bonus rate and manage the reward pool.
///
/// @dev SAMPLE CONTRACT FOR AUDIT DEMONSTRATION — contains intentionally
///      planted vulnerabilities. Do not deploy.
contract VulnerableVault {
    address public owner;

    /// @notice Bonus paid on withdrawals, in basis points of the withdrawn
    ///         amount (250 = 2.5%), funded from the reward pool.
    uint256 public bonusBps;

    /// @notice Amount of ETH reserved for bonus payouts.
    uint256 public rewardPool;

    mapping(address => uint256) public balances;

    event Deposit(address indexed user, uint256 amount);
    event Withdraw(address indexed user, uint256 amount, uint256 bonus);
    event BonusRateUpdated(uint256 newBonusBps);
    event RewardPoolFunded(uint256 amount);
    event EmergencyDrain(address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
        bonusBps = 250; // 2.5%
    }

    receive() external payable {}

    /// @notice Deposit ETH into the vault.
    function deposit() external payable {
        require(msg.value > 0, "deposit: zero amount");
        balances[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    /// @notice Withdraw `amount` of the caller's balance, plus the loyalty
    ///         bonus if the reward pool can cover it.
    function withdraw(uint256 amount) external {
        require(amount > 0, "withdraw: zero amount");
        require(balances[msg.sender] >= amount, "withdraw: insufficient balance");

        uint256 bonus = calculateBonus(amount);

        // Send principal + bonus to the caller.
        (bool sent, ) = msg.sender.call{value: amount + bonus}("");
        require(sent, "withdraw: transfer failed");

        if (bonus > 0) {
            rewardPool -= bonus;
        }
        balances[msg.sender] -= amount;

        emit Withdraw(msg.sender, amount, bonus);
    }

    /// @notice Loyalty bonus for a withdrawal of `amount` wei.
    function calculateBonus(uint256 amount) public view returns (uint256) {
        uint256 bonus = (amount * bonusBps) / 100;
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

    /// @notice Update the loyalty bonus rate (basis points).
    function setBonusRate(uint256 newBonusBps) external {
        bonusBps = newBonusBps;
        emit BonusRateUpdated(newBonusBps);
    }

    /// @notice Emergency function: sweep the contract's ETH to a recipient.
    function emergencyDrain(address payable to) external {
        uint256 amount = address(this).balance;
        (bool sent, ) = to.call{value: amount}("");
        require(sent, "drain: transfer failed");
        emit EmergencyDrain(to, amount);
    }

    /// @notice Total ETH currently held by the contract.
    function totalHeld() external view returns (uint256) {
        return address(this).balance;
    }
}
