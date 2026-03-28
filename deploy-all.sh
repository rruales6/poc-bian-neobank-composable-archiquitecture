#!/bin/bash
set -e

# Bypass deprovisioning states by incrementing RG definition if necessary
RG_NAME="NeobankPoc-rg-v2"

echo "1. Creating Azure Resource Group ($RG_NAME)..."
az group create --name $RG_NAME --location eastus -o none

echo "2. Deploying Bicep Infrastructure... (Provisions Cosmos DB, Event Hubs, Log Analytics, App Insights. Takes ~5-8 minutes)"
az deployment group create --resource-group $RG_NAME --template-file main.bicep -o none

echo "3. Retrieving the provisioned Function App Name..."
FUNC_APP_NAME=$(az functionapp list -g $RG_NAME --query "[0].name" -o tsv)

echo "4. Building Node.js Code Locally (TypeScript -> JS)..."
npm install > /dev/null 2>&1
npm run build > /dev/null 2>&1

echo "5. Publishing compiled code via Azure Functions Core Tools to $FUNC_APP_NAME..."
# Using --no-build ensures the exact, pre-compiled 'dist' folder is packaged 
# and dynamically read by the AzureWebJobsFeatureFlags worker indexer.
func azure functionapp publish $FUNC_APP_NAME --no-build

echo ""
echo "============================================="
echo "✅ DEPLOYMENT SUCCESSFUL!"
echo "============================================="
echo "Test the event choreography by sending a POST request to:"
echo "https://${FUNC_APP_NAME}.azurewebsites.net/api/customer-offer/v1/customer-offers/initiate"
