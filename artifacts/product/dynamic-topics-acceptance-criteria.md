# Dynamic Topics and Event Sources — Acceptance Criteria

## Topic catalogue

- **DT-01:** Given an administrator submits a valid topic, when the request succeeds, then the topic is persisted and appears in admin and user topic dropdowns.
- **DT-02:** Given a non-administrator submits a topic create, update, or delete request, then the API returns `403` and the catalogue is unchanged.
- **DT-03:** Given an administrator edits a topic, then future dropdowns show the new display data while the stable topic identity remains unchanged.
- **DT-04:** Given an administrator deletes a topic with no referencing alerts, then the topic is hard-deleted.
- **DT-04b:** Given an administrator attempts to delete a topic referenced by an alert, then deletion is blocked with an actionable “topic is in use” error and the alert remains unchanged.
- **DT-04a:** Given a new installation, then breaking news, market movement, and natural disaster topics exist without manual setup.
- **DT-05:** Duplicate topic slugs or invalid names are rejected with actionable validation errors.

## Source configuration

- **DT-06:** Given an administrator provides an API URL, valid polling interval, and supported credentials, then the configuration is stored without returning the credential value.
- **DT-07:** Given required source configuration is missing, then the topic is explicitly in demo mode and no external API request is made when the admin submits its demo event.
- **DT-08:** Given a configured API request fails, then the failure is recorded or reported explicitly and no demo event is submitted silently.
- **DT-09:** Given an invalid URL, unsupported credential form, or out-of-range interval, then configuration is rejected before persistence.
- **DT-10:** Credentials are absent from API responses, logs, SSE payloads, and frontend state.

## Demo delivery

- **DT-11:** Given an administrator selects an active topic in demo mode, when they submit the demo event, then the topic's deterministic normalized event is evaluated and matching subscribed users receive normal delivery processing.
- **DT-12:** Given no topic is selected or the topic is inactive, then submission is blocked with an actionable message.
- **DT-13:** Given a demo event is submitted twice with the same stable source identifier, then duplicate delivery work is not created.
- **DT-14:** Given a topic has no API URL, selecting it never calls an external source.

## Integration boundary

- **DT-15:** A future source adapter maps provider responses to the normalized event contract without changing topic matching or notification provider interfaces.
- **DT-16:** Malformed provider payloads, timeout, rate limit, and authentication failures are explicit failures and do not become successful empty or demo events.
