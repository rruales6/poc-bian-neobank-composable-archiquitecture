import { app, InvocationContext, output } from '@azure/functions';
import * as crypto from 'crypto';

// BIAN Service Domain: Party Authentication
// Subscribes to: offer-events
// Publishes to: kyc-events

const kycEventOutput = output.eventHub({
    eventHubName: 'kyc-events',
    connection: 'EventHubConnection'
});

const cosmosOutput = output.cosmosDB({
    databaseName: 'NeobankDb',
    containerName: 'PartyAuthentication_DB',
    connection: 'CosmosDbConnection',
    createIfNotExists: true
});

export async function processOfferInitiated(messages: any | any[], context: InvocationContext): Promise<void> {
    const events = Array.isArray(messages) ? messages : [messages];
    const outputs = [];
    const dbOutputs = [];

    for (const msg of events) {
        if (msg.type === 'OfferInitiatedEvent') {
            context.log(`[Party Authentication] Received OfferInitiatedEvent for offer ${msg.eventId}`);
            
            // Mock Document Validation and KYC process...
            context.log(`[Party Authentication] Scanning ID documents and checking anti-money laundering databases...`);
            
            const kycEvent = {
                eventId: crypto.randomUUID(),
                type: 'KYCApprovedEvent',
                data: {
                    originalOfferId: msg.eventId,
                    partyId: 'PTY-' + crypto.randomUUID().substring(0, 8).toUpperCase(),
                    status: 'APPROVED',
                    timestamp: new Date().toISOString()
                }
            };
            
            const kycRecord = {
                id: kycEvent.eventId,
                offerId: msg.eventId,
                partyId: kycEvent.data.partyId,
                status: 'APPROVED',
                timestamp: kycEvent.data.timestamp
            };
            
            context.log(`[Party Authentication] KYC validation successful. Saving Bounded Context and Publishing Event.`);
            outputs.push(kycEvent);
            dbOutputs.push(kycRecord);
        }
    }
    
    // Send bound outputs securely
    context.extraOutputs.set(kycEventOutput, outputs);
    context.extraOutputs.set(cosmosOutput, dbOutputs);
}

app.eventHub('partyAuthentication-processOffer', {
    connection: 'EventHubConnection',
    eventHubName: 'offer-events',
    cardinality: 'many',
    extraOutputs: [kycEventOutput, cosmosOutput],
    handler: processOfferInitiated
});
