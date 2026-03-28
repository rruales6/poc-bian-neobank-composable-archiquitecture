import { app, HttpRequest, HttpResponseInit, InvocationContext, output } from '@azure/functions';
import * as crypto from 'crypto';

const eventHubOutput = output.eventHub({
    eventHubName: 'offer-events',
    connection: 'EventHubConnection'
});

const cosmosOutput = output.cosmosDB({
    databaseName: 'NeobankDb',
    containerName: 'CustomerOffer_DB',
    connection: 'CosmosDbConnection',
    createIfNotExists: true
});

export async function initiateOffer(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
    try {
        const payload = await request.json() as any;
        const eventId = crypto.randomUUID();
        
        const offerEvent = {
            eventId: eventId,
            type: 'OfferInitiatedEvent',
            data: payload
        };
        
        // Save BIAN specific bounded context via Cosmos DB Output Binding
        const document = {
            id: eventId,
            documentType: 'CustomerOffer',
            state: 'INITIATED',
            payload: payload,
            timestamp: new Date().toISOString()
        };
        context.log(`[Customer Offer] Saving Control Record to Cosmos DB... id: ${eventId}`);
        context.extraOutputs.set(cosmosOutput, document);
        
        // Output event to event hub for choreography
        context.extraOutputs.set(eventHubOutput, [offerEvent]);

        return { body: `Customer Offer Initiated successfully. EventId: ${eventId}` };
    } catch (err: any) {
        context.error(`Error processing offer: ${err.message}`);
        return { status: 400, body: 'Invalid payload' };
    }
}

// REST API endpoint (exposed in APIM)
app.http('customerOffer-initiate', {
    methods: ['POST'],
    authLevel: 'anonymous', // In real world, authenticated via APIM
    route: 'customer-offer/v1/customer-offers/initiate',
    extraOutputs: [eventHubOutput, cosmosOutput],
    handler: initiateOffer
});


// Listener for Account Created to finalize the journey
app.eventHub('customerOffer-finalize', {
    connection: 'EventHubConnection',
    eventHubName: 'account-events',
    cardinality: 'many',
    handler: (messages: any | any[], context: InvocationContext) => {
        const events = Array.isArray(messages) ? messages : [messages];

        for (const message of events) {
            if (message.type === 'AccountCreatedEvent') {
                context.log(`[Customer Offer] BIAN Choreography complete. Account created (${message.data.accountId}) for Offer ${message.data.originalOfferId}.`);
                context.log(`[Customer Offer] => FINALIZING CONTRACT and PUSHING NOTIFICATION to Mock Mobile App in real-time.`);
            }
        }
    }
});
