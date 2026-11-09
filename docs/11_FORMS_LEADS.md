# 11 — Forms, Leads and Careers

## 1. Form builder
`FormField` types: text, email, phone (with country code), textarea, number, select, multi-select, radio, checkbox, checkbox group, date, file (private storage), hidden (UTM/source), consent checkbox (required, linked to the privacy page), heading/divider (layout only).

Each field has: `name`, `label`, `placeholder`, `help`, `required`, `width` (full/half), `validation` (min, max, pattern, allowed file types/size), `options[]`, and `conditional` (show the field if another field equals a value).

Form settings:
- `multiStep` (an array of steps for the Quote form)
- `recipients[]` (supports routing rules, e.g. by service selected)
- `subject` template
- `autoReply` (on/off, subject and body with `{{name}}` placeholders)
- `successMessage` or `redirectUrl` (thank-you page)
- `captcha` (none/recaptcha-v3/turnstile)
- `storeSubmissions` (default true)
- `webhookUrl` (optional, for future CRM)

Seeded forms: **Contact**, **Get a Quote** (multi-step: service, budget, timeline, details, contact), **Newsletter**, **Career Apply**, **Callback request** (popup).

## 2. Submission flow
1. Client-side validation using the same Zod schema, generated from the fields.
2. `POST /public/forms/:key/submit` checks the honeypot, the rate limit (5 per 10 minutes per IP), captcha verification and server-side validation. Files go to `uploads/private/...`.
3. Store the `FormSubmission` with IP, user agent, source URL and UTM parameters.
4. Queue emails: a notification to the recipients (HTML template with all fields and a link to the admin) and the auto-reply to the user.
5. Return success, and the frontend fires the analytics event.

Disposable or obviously spam submissions are marked `SPAM` automatically, using simple heuristics (links in the name field, all-caps, a blocklist).

## 3. Careers
- Job listing with filters for department, location, type and remote. The job detail page has JobPosting schema and the apply form (name, email, phone, LinkedIn, experience, resume PDF/DOC ≤ 5 MB, cover letter).
- Applications are stored in `JobApplication` with the resume as **private media**. HR is notified by email.
- Jobs past `validThrough` are hidden automatically and removed from the sitemap.

## 4. Email templates
React Email or MJML templates, themed with the site logo and primary colour: lead notification, auto-reply, application received, password reset, user invite, test email. Locally, all mail goes to **Mailpit** (http://localhost:8025).
