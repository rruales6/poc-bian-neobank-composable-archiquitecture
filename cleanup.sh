#!/bin/bash

# CAUTION: This will delete everything created for this PoC
echo "Tearing down Event-Driven Neobank PoC..."
echo "This will delete the Cosmos DB, Event Hubs, Function App, and Storage Account."

# Execute group deletion without prompting
az group delete --name NeobankPoc-rg-v2 --yes --no-wait

echo "Resource Group 'NeobankPoc-rg-v2' is now deleting in the background!"
echo "You won't be charged further for these resources."
