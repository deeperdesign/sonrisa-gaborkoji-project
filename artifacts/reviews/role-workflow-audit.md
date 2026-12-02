# Role Workflow Audit

## Confirmed product rule

The source brief says users set up alerts and separately requires an administration view. The approved MVP interpretation therefore treats alert definitions as personal user-owned resources:

- Regular users create, inspect, and remove their own alerts.
- Administrators manage topics and event/demo operations and inspect delivery activity.
- Administrators may enable or disable an existing alert as an operational control.
- Administrators do not create, rename, reconfigure, or delete user alerts.

## Findings and corrections

### High — Admin could create alerts

- **Evidence:** The generic `POST /alerts` endpoint accepted every authenticated role, and `Dashboard` rendered `AlertForm` for admins.
- **Correction:** `AlertService.create` now rejects administrators with an authorization error. `Dashboard` renders the form only for regular users.

### High — Admin could access personal alert-management controls

- **Evidence:** `AlertList` was rendered for admins, and generic update/delete routes allowed administrator mutation beyond the approved operational scope.
- **Correction:** `Dashboard` hides `AlertList` for admins. The API now permits administrators only to change `enabled`; administrator rename/reconfiguration and deletion are forbidden. User ownership checks remain unchanged.

### Medium — Admin dashboard loaded user-alert data unnecessarily

- **Evidence:** `AlertService.loadDashboard` requested `/alerts` for every role even though admins have no personal alert view.
- **Correction:** The frontend loads alerts only for regular users. Admin dashboard loading requests session, deliveries, and admin topic data without requesting personal alerts.

## Role-path audit

| Workflow | User | Admin | Result |
|---|---:|---:|---|
| Create alert | Allowed | Forbidden | Corrected |
| List personal alerts | Own alerts | Not shown in UI | Corrected |
| Delete alert | Own alerts | Forbidden | Corrected |
| Update alert fields/channels | Own alert | Forbidden | Corrected |
| Enable/disable alert | Own alert | Allowed operational control | Preserved |
| Create/edit/delete topics | Forbidden | Allowed | Correct |
| Submit topic demo event | Forbidden | Allowed | Correct |
| View delivery history | Own deliveries | All deliveries | Correct |
| Delivery SSE updates | Own updates | All updates | Correct |

## Validation evidence

- Backend: 10 suites, 38 tests passed in the Node 22 Docker environment.
- Frontend: 6 files, 19 tests passed.
- API and web production build passed.
