# TaskGuard practice app

A small task-management web app for the AMIT Playwright course. It runs only on your computer.

## Start and stop

Create a private `.env` file in the project root from `.env.example`. Then run these commands from this folder (the one that contains `compose.yaml`):

```
docker compose --env-file ../.env up -d
docker compose ps
docker compose --env-file ../.env down
```

`docker compose ps` must show `Up` and `healthy`. Then open http://localhost:3000.

If port 3000 is busy, start the app on another port and use that port in `baseURL` in `playwright.config.ts`:

- macOS and Linux: `TASKGUARD_PORT=3001 docker compose up -d`
- PowerShell: `$env:TASKGUARD_PORT='3001'` and then `docker compose up -d`

All data and login sessions are kept in memory. `docker compose down` followed by `docker compose up -d` gives you a clean app with one starting task, Write test plan.

## Account configuration

Set `TASKGUARD_ADMIN_EMAIL`, `TASKGUARD_ADMIN_PASSWORD`, `TASKGUARD_MEMBER_EMAIL` and `TASKGUARD_MEMBER_PASSWORD` in the process environment before starting the app. Keep the values private and do not commit them. The same variable names are used by the Playwright setup.

## Pages

- `/login`: Email, Password and the Sign in button. A wrong password shows Invalid email or password.
- `/`: the Dashboard heading. The Users link is shown to the admin only.
- `/tasks`: the form (Task title, Description, Priority, Due date, Add task) and the list of tasks.
- `/admin/users`: the admin sees the Users page; the member sees Access denied.
- `/health`: prints ok (used by the Docker health check).

## API (needs a login cookie)

- `GET /api/tasks`: 200 and an array of tasks `{ id, title, description, priority, dueDate, done }`
- `POST /api/tasks`: body `{ title, description, priority, dueDate }`; 201 and the created task
- `PATCH /api/tasks/{id}`: body `{ done: true }`; 200 and the task
- `DELETE /api/tasks/{id}`: 204

Priority is `low`, `medium` or `high`. Without a login cookie the API answers 401.
