import { app, InvocationContext, output } from '@azure/functions';
import * as crypto from 'crypto';

// BIAN Service Domain: Current Account
// Subscribes to: kyc-events
// Publishes to: account-events

const accountEventOutput = output.eventHub({
    eventHubName: 'account-events',
    connection: 'EventHubConnection'
});

const cosmosOutput = output.cosmosDB({
    databaseName: 'NeobankDb',
    containerName: 'CurrentAccount_DB',
    connection: 'CosmosDbConnection',
    createIfNotExists: true
});

export async function processKycApproved(messages: any | any[], context: InvocationContext): Promise<void> {
    const events = Array.isArray(messages) ? messages : [messages];
    const outputs = [];
    const dbOutputs = [];

    for (const msg of events) {
        if (msg.type === 'KYCApprovedEvent') {
            context.log(`[Current Account] Received KYCApprovedEvent for Party ${msg.data.partyId}`);
            
            // Mock Core Ledger setup using BIAN semantic APIs concept
            context.log(`[Current Account] Provisioning core ledger entry in isolated Cosmos Database...`);
            
            const accountId = 'ACT-' + Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
            
            const accountEvent = {
                eventId: crypto.randomUUID(),
                type: 'AccountCreatedEvent',
                data: {
                    originalOfferId: msg.data.originalOfferId,
                    partyId: msg.data.partyId,
                    accountId: accountId,
                    currency: 'USD',
                    status: 'ACTIVE'
                }
            };
            
            const accountRecord = {
                id: accountEvent.eventId,
                originalOfferId: accountEvent.data.originalOfferId,
                partyId: accountEvent.data.partyId,
                accountId: accountEvent.data.accountId,
                currency: accountEvent.data.currency,
                status: accountEvent.data.status,
                createdAt: new Date().toISOString()
            };
            
            context.log(`[Current Account] Ledger created. Saving true Database state and Publishing Event.`);
            outputs.push(accountEvent);
            dbOutputs.push(accountRecord);
        }
    }
    
    // Send event outputs synchronously across all layers
    context.extraOutputs.set(accountEventOutput, outputs);
    context.extraOutputs.set(cosmosOutput, dbOutputs);
}

app.eventHub('currentAccount-processKyc', {
    connection: 'EventHubConnection',
    eventHubName: 'kyc-events',
    cardinality: 'many',
    extraOutputs: [accountEventOutput, cosmosOutput],
    handler: processKycApproved
});
