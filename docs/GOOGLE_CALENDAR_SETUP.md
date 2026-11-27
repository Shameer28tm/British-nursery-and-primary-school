# Google Calendar Setup

Campus visit scheduling (`backend/src/integrations/googleCalendar.ts`) uses `Asia/Kolkata` timezone.

## Modes

- **Demo Mode (`DEMO_MODE=true`)**: Uses labelled `DEMO SAMPLE SLOTS`, checks local conflict indexes, and records simulated `DEMO-CAL-*` references.
- **Live Mode (`DEMO_MODE=false`)**: Requires `GOOGLE_CALENDAR_ENABLED=true`, `GOOGLE_CALENDAR_ID`, `GOOGLE_CLIENT_EMAIL`, and `GOOGLE_PRIVATE_KEY`. If any are missing, `bookVisit` refuses to confirm the booking and returns HTTP `503` so parents are never shown a false confirmation.
