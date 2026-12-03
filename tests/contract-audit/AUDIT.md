# Security Audit Report — VulnerableVault

| | |
|---|---|
| **Project** | VulnerableVault (ETH savings vault with loyalty bonus) |
| **Scope file** | `VulnerableVault.sol` (99 lines, Solidity ^0.8.20) |
| **Audit type** | Manual review, sample/demonstration engagement |
| **Fixed version** | `FixedVault.sol` (all findings remediated) |
| **Result** | **3 findings: 1 Critical, 1 High, 1 Medium** |

> ⚠️ This is a sample deliverable built for demonstration. The "vulnerable"
> contract contains intentionally planted bugs; the fixed contract shows the
> corresponding remediations.

---

## 1. Scope

The audit covers the single contract `VulnerableVault.sol`:

- `deposit()` / `withdraw(uint256)` — user fund flows
- `calculateBonus(uint256)` — loyalty-bonus computation
- `fundRewardPool()` — reward-pool funding
- `setBonusRate(uint256)` — privileged parameter setter
- `emergencyDrain(address)` — privileged emergency sweep

Out of scope: front-end, deployment scripts, and any contracts this vault
might later be integrated with.

## 2. Methodology

1. **Manual line-by-line review** of all state-changing functions, with
   attention to external-call ordering, access control, and arithmetic.
2. **Call-flow tracing** of every path that moves ETH (`call{value: ...}`),
   checking whether state is settled before the external call.
3. **Privilege mapping** — every function that mutates configuration or can
   move funds was checked for an authorisation guard.
4. **Arithmetic review** — unit consistency (wei vs. whole tokens, percent
   vs. basis points) and rounding behaviour in the bonus formula.
5. **Remediation & diff review** — each fix was implemented in
   `FixedVault.sol` and the two versions diffed to confirm the changes are
   exactly the recommended ones and nothing else changed semantically.

Severity scale: **Critical** = direct loss of user funds by an unprivileged
attacker; **High** = loss of funds or protocol value under realistic
conditions; **Medium** = loss limited in scope, or loss requiring a
privileged/mistaken action.

## 3. Summary of Findings

| ID | Title | Severity | Location | Status |
|----|-------|----------|----------|--------|
| F-01 | Reentrancy in `withdraw()` — balance updated after external call | **Critical** | `VulnerableVault.sol:46–62` | Fixed |
| F-02 | Missing access control on `emergencyDrain()` and `setBonusRate()` | **High** | `VulnerableVault.sol:82–93` | Fixed |
| F-03 | Bonus computed with wrong basis-point denominator (100 instead of 10,000) | **Medium** | `VulnerableVault.sol:65–72` | Fixed |

---

## 4. Findings

### F-01 — Reentrancy in `withdraw()` allows repeated withdrawals of the same balance

- **Severity:** Critical
- **Location:** `VulnerableVault.sol`, `withdraw()`, lines 46–62 — the
  external call is at line 53; the balance is only decremented at line 59.

**Description**

`withdraw()` sends ETH to `msg.sender` via a low-level `call` **before**
updating the caller's balance:

```solidity
(bool sent, ) = msg.sender.call{value: amount + bonus}("");   // line 53
require(sent, "withdraw: transfer failed");

if (bonus > 0) {
    rewardPool -= bonus;                                       // line 57
}
balances[msg.sender] -= amount;                                // line 59
```

This violates the checks-effects-interactions pattern. Because `call`
forwards all remaining gas, a caller that is a contract can re-enter
`withdraw()` from its `receive()`/`fallback()` while its recorded balance
is still untouched, and pass the `balances[msg.sender] >= amount` check
again.

**Impact**

An attacker deposits a small amount (e.g. 1 ETH), then withdraws it from an
attack contract that re-enters `withdraw()` on every receive. Each nested
call pays out the full amount again, so the attacker drains the vault —
including **other users' deposits** — until the contract balance is empty
or gas runs out. No privileges are required. This is the same bug class as
the 2016 DAO exploit.

**Recommendation**

1. Reorder `withdraw()` to checks-effects-interactions: compute the bonus,
   decrement `balances[msg.sender]` and `rewardPool` **before** the
   external call.
2. Add a reentrancy guard (`nonReentrant`, e.g. OpenZeppelin's
   `ReentrancyGuard`) as defence in depth.

Both are applied in `FixedVault.withdraw()`.

---

### F-02 — `emergencyDrain()` and `setBonusRate()` have no access control

- **Severity:** High
- **Location:** `VulnerableVault.sol`, `setBonusRate()` lines 82–85 and
  `emergencyDrain()` lines 88–93.

**Description**

The contract stores an `owner` (set in the constructor) but never checks
it. Two privileged-by-intent functions are callable by **anyone**:

```solidity
function setBonusRate(uint256 newBonusBps) external {          // line 82
    bonusBps = newBonusBps;
    ...
}

function emergencyDrain(address payable to) external {         // line 88
    uint256 amount = address(this).balance;
    (bool sent, ) = to.call{value: amount}("");                // line 90
    ...
}
```

**Impact**

- `emergencyDrain()` lets **any arbitrary address sweep the contract's
  entire ETH balance** — all user deposits and the reward pool — to itself
  in a single transaction. On its own this is a total-loss bug; it is rated
  High rather than Critical only because F-01 already provides an
  unprivileged drain path and the two overlap.
- `setBonusRate()` lets anyone set the bonus rate arbitrarily (e.g. to
  10,000), inflating every subsequent bonus payout and accelerating the
  drain of the reward pool (compounding F-03).

**Recommendation**

1. Restrict both functions with an `onlyOwner` modifier.
2. Defence in depth for `emergencyDrain()`: cap the sweep at **surplus**
   funds only — `balance − (total user balances + rewardPool)` — so even
   the owner (or a compromised owner key) cannot touch user liabilities.
   This requires tracking total outstanding balances.
3. Add a zero-address check on the drain recipient and a sanity cap on the
   bonus rate (see F-03).

All three are applied in `FixedVault` (`onlyOwner`, liability tracking via
`totalBalances`, surplus-only drain).

---

### F-03 — Bonus formula divides by 100 instead of 10,000 — bonus is 100× the intended rate

- **Severity:** Medium
- **Location:** `VulnerableVault.sol`, `calculateBonus()`, line 66.

**Description**

`bonusBps` is documented and configured in **basis points** (250 bps =
2.5%, denominator 10,000), but the formula divides by 100:

```solidity
uint256 bonus = (amount * bonusBps) / 100;                     // line 66
```

The result is a bonus of `amount × 250 / 100 = 2.5 × amount` — a **250%
bonus instead of 2.5%**, i.e. 100× the intended rate. The only thing
limiting the damage is the cap at `rewardPool` on lines 68–70.

**Impact**

Every withdrawal attempts to pay out a bonus equal to 250% of the amount
withdrawn. In practice each withdrawal simply takes the entire remaining
reward pool (the cap binds immediately), so the pool is emptied by the
first withdrawer(s) instead of being shared across users as intended. The
protocol loses the full reward pool, honest users lose the loyalty bonus
the pool was meant to fund, and — because the bonus is paid from the same
ETH balance that backs user deposits — sustained abuse erodes the funds
backing other users' balances. Rated Medium because the per-call payout is
bounded by the `rewardPool` counter; combined with F-02 (anyone can raise
the rate) the ceiling is worse.

**Recommendation**

Divide by 10,000, and cap the configurable rate at a sane maximum
(e.g. `MAX_BONUS_BPS = 1_000`, 10%) so a configuration mistake can never
again produce a bonus larger than a small fraction of the withdrawal:

```solidity
uint256 bonus = (amount * bonusBps) / 10_000;
```

Applied in `FixedVault.calculateBonus()` and `FixedVault.setBonusRate()`.

---

## 5. Informational Notes

- `withdraw()` relies on Solidity 0.8 checked arithmetic for
  `rewardPool -= bonus`; since `bonus` is capped at `rewardPool` this
  cannot underflow, but the fixed version decrements the pool before the
  external call as part of the F-01 reordering.
- `receive()` accepts ETH sent directly to the contract. In the vulnerable
  version such funds silently become drainable by anyone via F-02; in the
  fixed version they are exactly the "surplus" the (owner-only)
  `emergencyDrain()` is allowed to recover.
- No findings in `deposit()` or `fundRewardPool()`: both use checked
  addition on credited amounts only.

## 6. Conclusion

The vault as shipped is **not safe to deploy**: an unprivileged attacker
can empty it two independent ways (F-01, F-02), and its bonus economics are
broken by a units error (F-03). All three findings are remediated in
`FixedVault.sol` with minimal, standard patterns — checks-effects-
interactions plus a reentrancy guard, `onlyOwner` with a surplus-only
drain, and corrected basis-point math with a rate cap. A re-audit of the
fixed version confirms the external-call ordering, privilege checks, and
bonus formula now match the recommendations above.
