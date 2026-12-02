# Initial Acceptance-Criteria Draft

These criteria are intentionally technology-neutral and must be refined before implementation.

## Alert management

- **AC-01:** A user can create an alert with a name, at least one event category, explicit matching criteria, and one or more notification channels.
- **AC-02:** The system rejects an alert with no category, no matching criterion, or no valid channel destination.
- **AC-03:** A user can view, update, enable/disable, and delete their own alerts.
- **AC-04:** A user cannot view or mutate another user's alerts.

## Event processing

- **AC-05:** A normalized event matching an enabled alert creates a delivery outcome for each selected channel.
- **AC-06:** A normalized event that does not match an alert creates no delivery outcome for that alert.
- **AC-07:** Reprocessing the same event does not create duplicate delivery work for the same alert and channel.
- **AC-08:** The event category and matching decision are inspectable for debugging or administration.

## Notification channels

- **AC-09:** Email and Slack implement the same delivery contract while allowing channel-specific configuration and formatting.
- **AC-10:** A channel failure is recorded with an actionable status and does not masquerade as successful delivery.
- **AC-11:** Adding a new channel does not require changing alert rule evaluation logic.

## Administration

- **AC-12:** An authorized administrator can inspect users, alerts, processed events, and delivery outcomes.
- **AC-13:** An unauthorized user cannot access administrative views or actions.
- **AC-14:** Administrative views expose enough status and failure detail to investigate a delivery problem without exposing secrets.

## Evidence

- **AC-15:** A clean checkout contains documented setup and a reproducible smoke path.
- **AC-16:** The repository records meaningful milestone commits, prompts, decisions, rejected/corrected AI output, and validation results.
