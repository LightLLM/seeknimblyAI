# Vendor / Processor Register

| vendor | purpose | data shared | residency verified? | DPA status | notes |
|--------|---------|-------------|---------------------|------------|-------|
| Vercel | Frontend hosting | account sessions, logs | NOT VERIFIED HERE | TBD | Existing product |
| Supabase | DB for accounts/trials | account admin | NOT VERIFIED HERE | TBD | Existing product |
| OpenAI / model providers | LLM inference | sanitized hypothetical text only when enabled | NOT VERIFIED HERE | TBD | Disable unapproved fallback |
| Resend | Magic-link email | email, name, org | NOT VERIFIED HERE | TBD | Production email currently failing if misconfigured |
| Stripe | Billing | email, payment tokens via Stripe | Stripe-hosted | TBD | Existing product |
| FastAPI host (future) | Regulatory API | synthetic + account refs | TBD | TBD | Not provisioned |

Do not claim Canadian residency without verification of all processors.
