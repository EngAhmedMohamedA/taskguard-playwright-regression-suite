# TaskGuard Playwright Regression Suite

A TypeScript and Playwright Test framework for TaskGuard. It has separate UI and API projects and runs in GitHub Actions for pushes and pull requests to `main`.

## Requirements

- Node.js 22 and npm.
- Playwright Chromium for UI checks. The API project does not launch a browser.
- Docker Compose is optional; the app also runs directly with Node.js.

## Start the app locally

Set the variables in `.env.example` in your terminal session. Keep the values private and do not commit a populated `.env` file. From the project root, run:

```sh
node taskguard-app/server.js
```

The app listens on `http://127.0.0.1:3000`. Stop it with Ctrl+C.

## Install and run the suite

```sh
npm ci
npx playwright install --with-deps chromium
npm run typecheck
npm run test:smoke
npm run test:regression
npm run test:api
npm run test:stability
npm run report
```

The stability command repeats the UI project five times with four workers. UI authentication setup runs through a project dependency. Smoke tests carry `@smoke`; the remaining UI tests carry `@regression`.

## Coverage

The UI suite covers member and admin access, login errors, task creation and completion, task factory uniqueness and overrides, and empty/server-error/aborted/slow API response states. The API suite covers unauthenticated access and authenticated task create/read/update/delete operations.

Network mocks are registered before navigation and intercept only `GET /api/tasks`; other methods fall through to the app.

## Credentials and CI

Account values are read from environment variables. Configure the four `TASKGUARD_*` account values as GitHub repository secrets; the workflow maps them only to the test commands. Set `BASE_URL` as a repository Actions variable. The local app needs the same account values when it starts. `.env` is ignored; `.env.example` contains variable names only.

CI uploads separate UI and API HTML reports as artifacts. On `main`, the UI report is published to GitHub Pages. Failure traces and screenshots are retained in the test-results artifact.

## Folder structure

- `tests/`: UI setup, UI specs and API specs
- `pages/`: TasksPage page object
- `components/`: TaskItem component object
- `fixtures/`: page, role, seeding and cleanup fixtures
- `data/`: Faker task factory
- `taskguard-app/`: local practice app source
- `.github/workflows/playwright.yml`: CI jobs, report publication and quality gate
