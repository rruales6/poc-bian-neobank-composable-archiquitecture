# Cosmos DB True Integration

Currently, the PoC relies on console logs to mock the BIAN bounded contexts. We are going to completely replace these mock logs with actual state persistence using **Azure Cosmos DB Output Bindings**.

## Proposed Changes

### Azure Bicep Automation
We will extend `main.bicep` beyond just the Account layer. It will now automatically provision the target Database and exact Collections required to house the Bounded Contexts.
#### [MODIFY] [main.bicep](file:///Users/jruales/git/account-onboard-bian/main.bicep)
- Add `Microsoft.DocumentDB/databaseAccounts/sqlDatabases` for `NeobankDb`.
- Add `Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers` for:
  - `CustomerOffer_DB` (Partition Key: `/id`)
  - `PartyAuthentication_DB` (Partition Key: `/id`)
  - `CurrentAccount_DB`  (Partition Key: `/id`)

### Cosmos DB Output Bindings (V4 Model)
We will leverage `@azure/functions` native `output.cosmosDB` bindings in all three BIAN interfaces. This allows us to transparently inject JSON documents straight into the NoSQL databases concurrently along with Event Hub execution without writing raw boilerplate connection abstractions.

#### [MODIFY] [customerOffer.ts](file:///Users/jruales/git/account-onboard-bian/src/functions/customerOffer.ts)
- Add the `output.cosmosDB` named `cosmosOutput` targeting container `CustomerOffer_DB`.
- Create a document JSON object from the `payload`.
- Use `context.extraOutputs.set(cosmosOutput, document)` alongside the `eventHubOutput` push.

#### [MODIFY] [partyAuthentication.ts](file:///Users/jruales/git/account-onboard-bian/src/functions/partyAuthentication.ts)
- Add the `output.cosmosDB` targeting container `PartyAuthentication_DB`.
- Define the KYC validation result JSON object.
- Append to `context.extraOutputs` before returning the Event Hub event.

#### [MODIFY] [currentAccount.ts](file:///Users/jruales/git/account-onboard-bian/src/functions/currentAccount.ts)
- Add the `output.cosmosDB` targeting container `CurrentAccount_DB`.
- Map the generated `accountId`, `partyId`, and `currency` into a Ledger JSON Document.
- Append to `context.extraOutputs`.

## Verification Plan

### Automated Tests
- Once changes are completed, run `./deploy-all.sh`.

### Manual Verification
1. Open the Azure Portal and invoke the API via `curl` to initiate an offer.
2. Check Cosmos DB's **Data Explorer**. 
3. Drill down into `NeobankDb`.
4. Check the `Items` tab for all three containers and verify that JSON documents exist populated with the matching `CustomerName`, `DocumentID`, and generated Ledger Account strings.
