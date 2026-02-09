# Roastdoor Security & Improvement Plan

## Critical Issues (Fix Immediately)

### 1. API Keys Exposed
- **Status:** URGENT
- **Issue:** Gemini and OpenAI API keys were exposed in conversation
- **Action:** Regenerate keys from Google Cloud Console and OpenAI Platform
- **Files:** `.env.local` (keys should be rotated)

### 2. Rate Limiting Fails Open
- **Status:** HIGH
- **File:** `src/lib/rate-limit.ts:89-97`
- **Issue:** When Redis/KV is unavailable, all requests are allowed
- **Fix:** Change to fail-closed (deny requests when rate limiting fails)

### 3. Prompt Injection Vulnerability
- **Status:** HIGH
- **File:** `src/lib/prompt.ts:6-8`
- **Issue:** User input (name, context) directly interpolated into LLM prompts
- **Fix:** Sanitize inputs, use delimiters, implement content filtering

---

## Security Gaps (High Priority)

### 4. No Authentication on Sensitive Endpoints
- **File:** All API routes in `src/app/api/`
- **Issue:** Anyone can create roasts, reply as "management", access all data
- **Fix:** Add token-based authentication for creator actions

### 5. Public Roast Index (Information Disclosure)
- **File:** `src/app/api/roast/route.ts:16-18`
- **Issue:** GET /api/roast returns all names and codes publicly
- **Fix:** Require authentication or make index opt-in per roast

### 6. Reply Impersonation
- **File:** `src/app/api/reply/route.ts`
- **Issue:** Anyone can reply as "management" to any review
- **Fix:** Store creator token on roast creation, verify on reply

---

## Medium Priority Issues

### 7. Predictable Roast Codes
- **File:** `src/lib/validate.ts:20-46`
- **Issue:** Codes derived from first name (e.g., "John" -> "JQHN")
- **Fix:** Use random codes, keep name as display only

### 8. Race Condition in Code Generation
- **File:** `src/app/api/generate/route.ts:39-45`
- **Issue:** Check-then-act pattern can cause code collisions
- **Fix:** Use atomic operations or optimistic locking

### 9. No CORS/Origin Validation
- **File:** All API routes
- **Issue:** APIs callable from any website (CSRF risk)
- **Fix:** Add origin validation or CSRF tokens

### 10. Unlimited Reaction Inflation
- **File:** `src/app/api/react/route.ts:52-53`
- **Issue:** No per-user tracking, reactions can be inflated
- **Fix:** Track reactions per IP/session to prevent duplicates

---

## Code Quality Improvements

### 11. Missing Error Boundaries
- **File:** `src/app/page.tsx`
- **Issue:** React rendering errors crash entire app
- **Fix:** Add React Error Boundary component

### 12. No Request Timeout on LLM Calls
- **Files:** `src/lib/providers/*.ts`
- **Issue:** Fetch calls have no timeout, can hang indefinitely
- **Fix:** Add AbortController with timeout (e.g., 30 seconds)

### 13. Unvalidated LLM Response Schema
- **File:** `src/lib/providers/openai.ts:50-56`
- **Issue:** Parsed JSON cast directly to Suggestion[] without validation
- **Fix:** Add Zod schema validation for LLM responses

### 14. In-Memory Fallback Ineffective on Vercel
- **File:** `src/lib/db.ts`
- **Issue:** memoryStore resets between serverless invocations
- **Note:** This is expected behavior; only works for local dev

---

## Implementation Priority

| Phase | Tasks |
|-------|-------|
| **Phase 1** | Regenerate API keys, fix rate-limit fail-open |
| **Phase 2** | Add prompt sanitization, hide public index |
| **Phase 3** | Implement creator token for replies |
| **Phase 4** | Random codes, race condition fix, CORS |
| **Phase 5** | Error boundaries, timeouts, schema validation |

---

## Notes

- App is functional for trusted friend groups
- Not recommended for public internet without Phase 1-3 fixes
- Consider adding terms of service and content moderation for public use
