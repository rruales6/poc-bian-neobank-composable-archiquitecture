# BIAN Event-Driven Neobank Choreography

This document captures the final setup and successful execution of the Zero-Friction Mobile Neobank PoC running natively on Azure Serverless Infrastructure.

## 🚀 Final Architecture Highlights
1. **Node 20 (LTS)**: Upgraded underlying OS images and configuration settings (`~20`) so modern `npm` packages don't crash Azure's ASP.NET Worker.
2. **Worker Indexing**: The Azure Node **v4 Programming Model** requires configuring `AzureWebJobsFeatureFlags=EnableWorkerIndexing`. Without this, Azure cannot recursively locate `app.http` functions inside `.js` paths, leading to mysterious empty UI portals or 500.30 startup failures!
3. **Application Insights Native Integration**: Instead of dumping telemetry to a volatile file-system, we provisioned a Log Analytics Workspace and an Application Insights component automatically via Bicep.

---

## 🛠️ Deployment Methodology

To successfully bypass Azure's remote build restrictions and natively deploy TypeScript Functions, use the updated `deploy-all.sh` flow:

1. **Infrastructure as Code**: Run Bicep to provision the Cosmos DB instance, Event Hubs, Telemetry layer, and the Windows empty Function slot.
2. **Local Compilation (`tsc`)**: Run `npm install && npm run build` locally. This guarantees the TypeScript translates down to raw CJS JavaScript smoothly without relying on Kudu build queues.
3. **Core Tools Publish**: Use `func azure functionapp publish <APP_NAME> --no-build` to package the compiled `dist/` directory perfectly and inject it into the `WEBSITE_RUN_FROM_PACKAGE` binding constraint. This skips generic Zip APIs and triggers `Syncing Triggers` immediately!

---

## 💻 Testing the Live Environment

You can initiate the Mobile Onboarding Flow from your terminal using standard POST commands:

```bash
curl -X POST https://<YOUR_APP_NAME>.azurewebsites.net/api/customer-offer/v1/customer-offers/initiate \
-H "Content-Type: application/json" \
-d '{
  "customerName": "Jane Doe",
  "documentId": "ID-987654321",
  "productCode": "PREMIUM_CHECKING"
}'
```

### Telemetry / Results
You will receive an instant `200 OK` from the `Customer Offer` Domain. At the exact same microsecond, the backend Event Hubs begin the choreography:

1. Customer Offer logs the initial payload explicitly in the **Application Insights -> Log stream**.
2. **Party Authentication** catches the `OfferInitiatedEvent` on the *offer-events* topic, fires the KYC logic, and writes its bounded context out to the Cosmos DB `PartyAuthentication_DB` schema.
3. **Current Account** consumes the KYC Approval, instantly generating a core ledger string.
4. Finally, **Customer Offer** consumes the *account-events* topic and announces `[Customer Offer] => FINALIZING CONTRACT`.

If you ever wish to delete the entire stack gracefully so it incurs zero charges overnight, simply execute:

```bash
./cleanup.sh
```
