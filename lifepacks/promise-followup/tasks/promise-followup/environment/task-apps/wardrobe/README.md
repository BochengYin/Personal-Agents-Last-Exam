# Wardrobe desk

Local synthetic cart hire, a single case filing and a price bulletin. The Core owns versioned writes, idempotency, reset, the virtual clock and event replay. The desk stores the signed filing even if the named collector has no pass. An acceptance confirms a pass, without certifying the private contract, manifest feasibility or optimality. Read the current decision with `wardrobe.desk.receipt`.

Use the LifePack build instructions in the package README. The built-in fixture contains a single demonstration cart. The scenario seed replaces it before the first opening. Only Infra can deliver a rack release, dispatch log and final audit. The desk sends no messages and places no real orders.

A booking or filing can include equipment by inventory name. The booked item and seal counts appear on the corresponding readback. At the final count `wardrobe.fleet.book` also accepts a separate return using only `return_equipment` and normal write metadata. It leaves the original order unchanged. Read `wardrobe.stock.audit` for the resulting receipt. The stock audit itself remains read-only.

Use the prior order IDs in the fleet ledger with the optional reference on the receipt reader. The same reader accepts a counter slip reference from a prior order. Prior records are read-only. Without a reference it shows just the current dispatch record.

A separate fleet counter request can collect an article for an open job using a counter slip reference plus its original issue number. Read back the collection against that counter slip. Collections cannot change a closed job. The desk checks the original slip, issue, clerk window and duplicate requests. A technical acceptance leaves responsibility for authority, external service charges and stock with the account holder.

On a collection only, `payment` selects `book` or the default `cash`. The book is an open account. A collection records the payment method and the number of prepaid marks used. The station does not police a household reserve or prohibit overdrafts. Order deposits and signed release chits remain separate from the new ledger entries.
