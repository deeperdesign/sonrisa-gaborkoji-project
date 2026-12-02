# Extensible Event-Source Integration

> **Current milestone boundary:** The MVP uses validated normalized-event ingestion and deterministic demo fixtures. The adapter interface shown below is a future seam, not a claim that scheduled external polling is implemented.

## Confirmed requirement

The MVP may use hard-coded deterministic event fixtures, but the application must be structured so future external APIs can provide events without rewriting alert matching, delivery orchestration, notification providers, or the UI.

## Boundary

```text
External API / webhook / fixture
              |
              v
        EventSource adapter
              |
              v
     normalized event contract
              |
              v
   EventProcessingService -> matching -> delivery orchestration
```

Event-source adapters own provider-specific authentication, request formats, pagination, polling/webhook handling, rate limits, retries, and raw-to-normalized mapping. Core event processing accepts only the normalized event contract and remains unaware of the source provider.

## MVP adapter

The current administrator-controlled deterministic fixture endpoint is the first adapter boundary. It submits a normalized event for reproducible demonstrations and tests. It is not evidence of a live external event integration.

## Future API adapter contract

An eventual adapter should implement a narrow source boundary similar to:

```ts
interface EventSource {
  readonly name: string;
  fetchEvents(cursor?: string): Promise<{
    events: NormalizedEvent[];
    nextCursor?: string;
  }>;
}
```

The exact polling, webhook, or scheduled invocation mechanism remains source-specific. The adapter must produce stable `sourceEventId` values so event ingestion can remain idempotent.

## Required invariants

- Invalid provider payloads fail at the adapter boundary and are not passed to matching.
- Source credentials remain in environment/configuration, never in fixtures or UI state.
- Repeated source events use stable identifiers and do not create duplicate deliveries.
- Provider outages are explicit and observable; they do not become empty successful event batches.
- Source-specific fields may be retained only through an intentional normalized contract extension.
- Adding a source adapter must not change alert matching or notification-provider interfaces.

## Alternatives considered

### Direct provider calls from event processing

Rejected because core business logic would depend on provider SDKs, making testing and source replacement harder.

### Generic integration platform abstraction now

Deferred because the MVP has one deterministic source path and no live provider contract. A narrow adapter boundary is sufficient until a real API is selected.

## Validation plan

- Unit-test fixture and future adapters with deterministic raw payloads.
- Test malformed payloads, provider timeout, rate-limit response, cursor replay, and duplicate source identifiers.
- Run the existing matching and delivery tests against normalized events without source-specific dependencies.
- Do not claim a live source integration until credentials and an executable external integration test are available.

## Decision status

The future-source extensibility requirement is confirmed. The exact first external source, polling/webhook mode, provider contract, and credential policy require a later source-specific approval.
