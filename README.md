# Event-Driven Neobank PoC (BIAN on Azure)

This repository contains a Proof of Concept (PoC) demonstrating a **Zero-Friction Mobile Onboarding Flow** utilizing a highly decoupled, composable event-driven architecture based strictly on **BIAN (Banking Industry Architecture Network)** principles.

**This PoC is based on the architectural guidelines proposed in the BIAN article:** [BIAN-Based Composable Architecture for Neobanks](https://bian.org/blog/bian-based-composable-architecture-for-neobanks/).

## 🎯 Purpose of this PoC

Traditional banking architectures rely heavily on monolithic orchestrators (e.g., an omnipotent API that tells every service what to do sequentially). 

This PoC eliminates the central orchestrator by utilizing pure **Event Choreography**. We have built three autonomous Packaged Business Capabilities (PBCs) acting as BIAN Service Domains, running entirely on Azure Serverless (Node.js Azure Functions):

1. **Customer Offer PBC**: Initiates the product contract and handles final presentation.
2. **Party Authentication PBC**: Handles strict KYC and identity verification.
3. **Current Account PBC**: Provisions the core ledger account.

By communicating entirely asynchronously via **Azure Event Hubs** and persisting isolated bounded contexts in **Azure Cosmos DB** (Database-per-Service pattern), each capability operates fully independently. The system is designed to seamlessly scale under intense load without synchronous blocking bottlenecks.

---

## 🏗️ Technical Architecture

- **Compute**: Azure Functions (Serverless Node 20 LTS, Native V4 Programming Model)
- **Event Bus**: Azure Event Hubs (Isolated Topics: `offer-events`, `kyc-events`, `account-events`)
- **Data Persistence**: Azure Cosmos DB (Isolated Collections)
- **Infrastructure as Code**: Azure Bicep Automation (`main.bicep`)
- **Telemetry**: Native Application Insights integration

---

## 🚀 Next Steps: True Composable Banking

The defining trait of this architecture is its infinite extensibility. Because there is no central orchestrator forcing sequence, you can inject entirely new business logic at any point without modifying existing services. 

### Processing Events from Multiple PBCs
Going forward, a single PBC has the capability to transparently ingest bounded-context streams from *multiple* different topics to make extremely sophisticated domain decisions without making HTTP calls.

**Example Next Step - Fraud & Risk PBC**:
Imagine adding a new **Anti-Fraud PBC**:
- It subscribes to both `offer-events` (originating from Customer Offer) AND `kyc-events` (originating from Party Authentication).
- By digesting events from multiple capabilities simultaneously, the Fraud PBC can calculate a dynamic risk score.
- It then publishes a `FraudClearanceEvent` to `risk-events`—and you update the Current Account PBC's event trigger to require both KYC and Fraud clearance!

By orchestrating purely over events, domains remain fully decoupled while maintaining full BIAN semantic compliance.

---

## 📖 Deployment Instructions

To cleanly deploy the entire infrastructure stack and backend code using the Azure CLI:

```bash
# Provision Azure Resources (Bicep), compile TypeScript natively, and trigger Oryx sync
./deploy-all.sh
```

To permanently delete all resources and halt billing instantly:

```bash
./cleanup.sh
```
