# CI Failure Triage Log

This log documents the three diagnostic pull requests, their first failing runs, the evidence used to classify each failure, and the verified fix or recovery. Run links refer to GitHub Actions records; credentials and secret values are intentionally omitted.

## Summary

| Scenario | First failing run | Failure class | What failed | Resolution | Verification |
| --- | --- | --- | --- | --- | --- |
| Product authorization regression (PR #1) | [run 50081713920](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081713920) | Application defect | Admin was denied `/admin/users`; authorization guard was inverted. | Restore administrator-only guard in `taskguard-app/server.js`. | [green run 50083456605](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50083456605) |
| Inverted access assertion (PR #2) | [run 50081789208](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081789208) | Test defect | A test expected the correct “Access denied” heading to be hidden. | Assert that the heading is visible and access remains denied. | [green run 50083476346](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50083476346) |
| Incorrect `BASE_URL` (PR #3) | [run 50081903725, attempt 1](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081903725/attempts/1) | Environment/configuration defect | Playwright could not reach the app because `BASE_URL` targeted an unused port. | Restore `BASE_URL` to `http://127.0.0.1:3000`; rerun. | [run 50081903725, attempt 2](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081903725/attempts/2) |

## PR #1 — Product authorization regression

- Pull request: [#1, Diagnose product regression: admin route access](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/1)
- Initial failing run: [50081713920](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081713920)
- Fixed run: [50083456605](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50083456605)

### Triage

1. **Which step stopped?** `ui-tests` failed; the API job passed. The failed UI assertions caused `quality-gate` to fail.
2. **What was the error?** The Playwright output included:

   ```text
   Error: expect(locator).toBeVisible() failed
   Locator: getByRole('heading', { name: 'Users' })
   Expected: visible
   Error: element(s) not found
   ```

3. **What changed since the last green run?** The diagnostic PR inverted the role condition in the `/admin/users` guard in `taskguard-app/server.js`.
4. **One test or many?** Multiple UI access checks failed; the API tests passed.
5. **What did the trace show?** The administrator request to `/admin/users` returned HTTP 403 and displayed “Access denied” rather than the Users page. The role guard was granting the member role and rejecting the administrator.

**Classification:** Product/application defect. The server authorization rule contradicted the intended administrator-only access behavior.

**Fix and verification:** Restore the administrator-only condition in `taskguard-app/server.js`. The corrected PR run passed the API and UI checks and the required `quality-gate` check.

**Draft bug report:**

- **Title:** Admin is denied the Users page while a member receives access.
- **Expected:** An administrator can open `/admin/users`; a member is denied.
- **Actual:** The inverted server role guard rejects the administrator and permits the member.
- **Requirement broken:** The Users route must be restricted to administrators.
- **Evidence:** The failed Playwright assertion and trace show the administrator request returning 403 with “Access denied”.

## PR #2 — Inverted test assertion

- Pull request: [#2, Diagnose test regression: inverted access assertion](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/2)
- Initial failing run: [50081789208](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081789208)
- Fixed run: [50083476346](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50083476346)

### Triage

1. **Which step stopped?** `ui-tests` failed; `api-tests` passed and `quality-gate` failed as a consequence.
2. **What was the error?** The Playwright output included:

   ```text
   Error: expect(locator).toBeHidden() failed
   Locator: getByRole('heading', { name: 'Access denied' })
   Expected: hidden
   Received: visible
   ```

3. **What changed since the last green run?** The diagnostic PR changed the member access test in `tests/access.spec.ts` to expect the access-denied heading to be hidden.
4. **One test or many?** One UI assertion failed; the remaining UI tests and API tests passed.
5. **What did the trace show?** The member's request to `/admin/users` returned HTTP 403 and the page rendered an `<h1>` with “Access denied”. The application behavior was correct; the test expectation was reversed.

**Learner's initial classification (recorded before the AI check):** “خلل اختبار: التوقع يخالف السلوك الصحيح، إذ يجب أن يظهر Access denied.”

**Classification:** Test defect. The assertion contradicted the observed, intended authorization behavior.

**Fix and verification:** Restore the visible-heading assertion in `tests/access.spec.ts` and retain the denied response check. The subsequent run passed.

### AI check

- **Redacted prompt:** “In a Playwright role-access test, a member requests `/admin/users`. The response is 403 and the trace shows the visible heading `Access denied`. The test fails because it expected that heading to be hidden. Classify the likely failure and state what evidence to verify. Do not assume any credentials or private repository data.”
- **AI suggestion:** This is likely a test defect: the hidden assertion conflicts with the observed access-denied page. Check the response status, rendered heading, and test diff, then assert the heading is visible while access stays denied.
- **Verification:** The trace showed HTTP 403 and a visible “Access denied” heading; inspection of the diff confirmed the inverted `toBeHidden()` assertion. Restoring the visible assertion made the run pass.
- **Decision:** Accepted, because the suggestion matched both the trace and the changed assertion.
- **Reflection:** The classification was reached before consulting AI. The trace and source diff, rather than the AI suggestion alone, established the cause.

## PR #3 — Incorrect CI environment URL

- Pull request: [#3, Diagnose CI environment regression: BASE_URL](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/3)
- Initial failing run: [50081903725, attempt 1](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081903725/attempts/1)
- Re-run after correction: [50081903725, attempt 2](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081903725/attempts/2)

### Triage

1. **Which step stopped?** Both `api-tests` and `ui-tests` stopped while Playwright was waiting for its configured web server; `quality-gate` then failed.
2. **What was the error?** Both jobs reported:

   ```text
   Error: Timed out waiting 30000ms from config.webServer.
   ```

3. **What changed since the last green run?** The diagnostic PR makes a README-only change; the repository Actions variable `BASE_URL` was temporarily set to the unreachable port `3999` instead of the app's port `3000`.
4. **One test or many?** Neither suite got to execute its tests; both jobs timed out waiting for the app.
5. **What did the trace show?** No Playwright test trace was produced because startup did not complete. The web-server timeout and configured URL identify the failure before test execution.

**Classification:** Environment/configuration failure, not a product or test regression.

**Fix and verification:** Restore `BASE_URL` to `http://127.0.0.1:3000` and rerun the failed workflow attempt. The rerun passed. The README-only change does not alter application or test source.

## Main branch CI recovery

- Initial failing run: [50080085281](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50080085281)
- Green run: [50080909520](https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50080909520)

The initial Linux CI failure was a syntax error caused by literal trailing `\n` characters in `fixtures/index.ts` (`Expecting Unicode escape sequence \\uXXXX`). The stray characters were removed in commit `9de54be`. The later run passed its API, UI, report publication, and quality-gate jobs.
