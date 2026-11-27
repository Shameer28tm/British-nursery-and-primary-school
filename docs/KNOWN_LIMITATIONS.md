# Known Limitations & Pending School Authorizations

1. **Unverified School Details**: Official phone, email, principal name, academic year, admission open dates, fee structure, timings, facilities, transport routes, and school history are intentionally marked `"Information to be confirmed by school administration."` until entered and verified by authorized school staff.
2. **Independent Demonstration Notice**: This system is an independent AI admissions demonstration pending formal authorization by British Nursery & Primary School, Kottar, Nagercoil.
3. **Third-Party Integrations Disabled Until Configured**:
   - **WhatsApp Cloud API**: Outbound delivery stays disabled until Meta Business verification (`WHATSAPP_BUSINESS_CONFIG_VERIFIED=true`) and approved templates exist.
   - **Google Calendar**: Live calendar creation requires `GOOGLE_CALENDAR_ENABLED=true` and service account credentials; demo mode uses isolated sample slots.
   - **OpenAI API**: Without `OPENAI_API_KEY`, the server runs the deterministic multilingual Demo AI Engine.
   - **Supabase**: Without `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`, live mode raises an explicit configuration error; demo mode uses an isolated in-memory store.
4. **Demo Store Persistence**: In `DEMO_MODE=true`, data resets on backend restart or via the admin **Reset Demo Data** action.
