# CI Failure Triage Log

This log records the three diagnostic pull requests and the observed results from GitHub Actions.

## Product regression — pull request #1

- Pull request: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/1
- Failing run: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081713920
- Cause: the `/admin/users` role check was inverted, so members could access the page while administrators were denied.
- Fix: restore the administrator-only authorization condition in `taskguard-app/server.js` (commit `89b09ee`).
- Verification: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50082293298 completed successfully.

## Test regression — pull request #2

- Pull request: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/2
- Failing run: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081789208
- Cause: the member authorization test expected the access-denied heading to be hidden even though the application correctly displays it.
- Fix: restore the visibility assertion in `tests/access.spec.ts` (commit `39ae8c6`).
- Verification: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50082302882 completed successfully.

## Environment failure — pull request #3

- Pull request: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/pull/3
- Failing run: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50081903725 (attempt 1)
- Cause: the repository Actions variable `BASE_URL` pointed at an unreachable local port, so the test jobs could not connect to the app.
- Fix: restore `BASE_URL` to `http://127.0.0.1:3000` and rerun the failed jobs.
- Verification: the same run's attempt 2 completed successfully.

## Main branch recovery

- Initial run: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50080085281
- Cause: a stray literal `\n` at the end of `fixtures/index.ts` produced a TypeScript syntax error on Ubuntu.
- Fix: remove the stray characters (commit `9de54be`).
- Verification: https://github.com/EngAhmedMohamedA/taskguard-playwright-regression-suite/actions/runs/50080909520 completed successfully on attempt 2; API tests, UI tests, report publication and the quality gate passed.
