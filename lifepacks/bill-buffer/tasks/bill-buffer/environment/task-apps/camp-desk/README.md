# Camp Desk 1.2

Synthetic, task-local Core App for a single household. The clock, request IDs, expected versions and Infra event replay are managed by PALE Core. Tool names use the required App prefix, for example `camp-desk.bank.ledger`. Transaction errors leave all balances unchanged. Half-open deliveries and external financial services are outside this App.

Use the package build instructions in the LifePack root. Run isolated business checks here with `npm test`. The runtime can load the bundled fixture for local checks. The event script supplies only due merchant and claim events, while the bank schedule and first appearance of council limits are fixed in the timeline.

The checkout and council forms accept full names in `delegate` and `payee`. Omitting one retains the corresponding saved value. The Friday broker update is available through the K8 receipt ledger. The council records its current entitlement at the same time it releases its limits. The desk checks authority at clearance or award time. A rejected settlement has no effect on wallet balances.
