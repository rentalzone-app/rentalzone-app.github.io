// Configuration of the deletion pages. Nothing here is secret. Set RZ_DELETION_API_URL when building.
// captcha: { provider: 'none' | 'turnstile' | 'hcaptcha', siteKey: '' }  (a real provider also needs its script origin added to the page CSP)
window.RZ_DELETION = { api: "https://rsoccuuuvzbygirqkaia.supabase.co/functions/v1/account-deletion-web", captcha: { provider: "turnstile", siteKey: "0x4AAAAAAGYBjXW8bo4TRqjH" } };
