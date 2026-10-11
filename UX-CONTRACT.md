# UX Contract

## Product context

Russian territorial strategy for single player and friends. Matches live in
memory on one service instance. Guest identity is signed by this server.
The economy source of truth is packages/engine-lib/src/configuration/IndustrialEconomy.ts.
Game rules and income are calculated in the same deterministic engine on
both single player and network clients. Source/license policy: UPSTREAM.md.

## Visual contract

DESIGN.md mirrors the existing runtime palette in src/client/styles.css;
neither creates a duplicate theme. Upstream controls retain ownership.

## Canonical UI Map

| Capability     | Canonical owner                   | Source of truth                             | Allowed variants                      | Verification                  |
| -------------- | --------------------------------- | ------------------------------------------- | ------------------------------------- | ----------------------------- |
| Form           | GameConfigSettings and LobbyModal | src/client/components/GameConfigSettings.ts | single player / private host          | browser lobby and selection   |
| Select/Listbox | GameConfigSettings                | src/client/components/GameConfigSettings.ts | existing card groups / native selects | keyboard and difficulty cards |
| Scrollbar      | upstream core styles              | src/client/styles.css                       | modal overflow / map viewport         | desktop and mobile browser    |
| Toast          | InGameModal                       | src/client/InGameModal.ts                   | confirmation / error                  | reconnect and failures        |

## Behavior

Factories pay only after construction and while active. Production follows
the current owner after capture. Income rows show measured gross gold per
minute over up to two minutes; no income history means zero until sampled.
New identity is requested once even if two joins start concurrently.
Room errors preserve the existing retry path. Private room codes remain
copyable and shareable. No shop or official account login is offered here.
Server restart ends current matches; reconnect to a still-running server
retains identity and replays missing game turns.
