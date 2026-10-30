# Paanigraha CRM

A Django REST API and React + Material UI employee directory with JWT
authentication, profile-photo uploads, inventory management, and sales entry.

## Backend

From `backend/`, install the Python dependencies and create the database:

```sh
python -m pip install -r requirements.txt
export DJANGO_SECRET_KEY='replace-with-a-local-development-secret'
export DJANGO_DEBUG=True
python manage.py migrate
```

The backend loads `DATABASE_URL` from the project-root `.env` or `.env.local`;
Neon's CLI writes its branch connection strings to `.env.local`. Environment
variables already set by the shell or host take precedence. Application
requests use Neon's pooled `DATABASE_URL`; use the direct
`DATABASE_URL_UNPOOLED` connection for schema migrations.

Create the initial administrator securely with Django's interactive prompt:

```sh
python manage.py createsuperuser
```

Use `/pgadmin` in the web app for that account. Team members use `/` or
`/login`; administrator and team-member sign-in are separate pages.

Start the API server after creating the administrator:

```sh
python manage.py runserver
```

The development API runs at `http://127.0.0.1:8000/api/`.

## Frontend

From `frontend/`, install JavaScript dependencies and start the Vite server:

```sh
npm install
npm run dev
```

The development server proxies `/api` requests to `http://127.0.0.1:8000`.

## Production deployment

Deploy the Django API and Vite frontend as separate services, or serve the
frontend build from a static host. Use Python 3.10+ and Node.js 20.19+ or
22.12+. Do not use SQLite or Django's development server for production.

For the backend service, install `backend/requirements.txt` with `backend/` as
the working directory and configure these environment variables:

- `DJANGO_SECRET_KEY`: a unique, high-entropy secret stored in the host's secret
  manager. Django refuses to start without it.
- `DJANGO_DEBUG=False` (the default).
- `DJANGO_ALLOWED_HOSTS`: comma-separated hostnames, without schemes.
- `DATABASE_URL`: PostgreSQL connection URL. `DATABASE_SSL_REQUIRE=True` enables
  TLS verification requirements for the database connection when supported by
  the hosting provider.
- `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`: comma-separated frontend
  origin URLs, including `https://` and no paths.
- `MEDIA_ROOT`: a writable persistent volume path for employee profile photos.
  This is only needed if Neon Object Storage credentials are not configured;
  the default local media directory is not durable on ephemeral hosts.
- Neon Object Storage credentials (`AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, and `AWS_REGION`) are injected
  by the declared private `assets` bucket. Django stores employee photo uploads
  there and returns signed URLs; do not copy these credentials into frontend
  variables or commit `.env.local`.
- `SECURE_SSL_REDIRECT=True` when HTTPS is terminated by a trusted reverse
  proxy. The app trusts `X-Forwarded-Proto` from that proxy.
- `SECURE_HSTS_INCLUDE_SUBDOMAINS=True` only if every subdomain is HTTPS-only;
  `SECURE_HSTS_PRELOAD=True` only if you intend to request browser preload
  inclusion. Both are optional and Django's deployment check warns about them.

Run these commands for a deployment:

```sh
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py check --deploy
gunicorn pgcrm_main.wsgi:application --bind 0.0.0.0:$PORT
```

Configure the host's readiness/health check to request `/health/`; it returns
`200` only when the database is reachable. Back up the PostgreSQL database and
the persistent media volume separately.

For the frontend service, install dependencies in `frontend/`, set
`VITE_API_URL` to the backend's absolute API URL (for example,
`https://api.example.com/api`), then run `npm run build`. Publish `frontend/dist`
and configure the static host to route unknown paths to `index.html` for
client-side navigation. `VITE_API_URL` is embedded in the public frontend
bundle; never put secrets in `VITE_*` variables.

## API routes

- `POST /api/employees/register/` creates an employee profile and returns JWT
  access and refresh tokens for public employee registration. Submit a
  `multipart/form-data` body with `employee_id`, `username`, `full_name`,
  `designation`, `date_of_birth` (`YYYY-MM-DD`), `password`,
  `confirm_password`, `phone_number`, optional `office_location_id` and
  `department_id`, `office_phone`, `personal_email`, `date_of_joining`,
  `date_of_leaving`, `basic_salary`, and optional `profile_picture` (up to 5 MB).
  The employee's `age` is calculated from `date_of_birth` and is not stored.
- `POST /api/auth/token/` exchanges `username` and `password` for JWT tokens.
- `POST /api/auth/admin/token/` is the separate administrator login and only
  issues tokens to staff/superuser accounts.
- `POST /api/auth/token/refresh/` refreshes an access token.
  The frontend stores the refresh token for the current session and retries
  authenticated requests once when an access token expires. Existing sessions
  without a stored refresh token must sign in again once.
- `POST /api/auth/logout/` records an authenticated user's explicit sign-out.
- `GET /api/admin/login-sessions/` returns employee login sessions to
  administrators only. Optional `from_date` and `to_date` query parameters
  filter by login date. A session is active while its refresh token is valid
  and it has not been explicitly signed out. A browser closing or losing its
  network cannot report an exact logout time; such sessions are shown as ended
  when their refresh token expires, with no logout timestamp. This records
  login activity from deployment onward; earlier sessions are not reconstructed.
- `GET /api/auth/me/` returns the authenticated user's role and account details.
- `GET /api/organization-options/` returns office locations, departments, and
  inventory item types to authenticated users.
  Administrators can `POST` an option using category `office_location`,
  `department`, or `item_type`, and `DELETE
  /api/organization-options/<id>/` to remove an unused option.
- `POST /api/employees/create/` creates a user and requires
  `Authorization: Bearer <access-token>`. Administrators can create
  administrators, managers, team leaders, and employees. Managers can create
  employees and team leaders only. Employee IDs must be unique. Optional
  employee details include an additional contact and relation, qualification
  (below 10th, SSLC, +2, Graduate, or Post Graduate), qualification details,
  multiline address, Aadhaar number, bank name, account number, and IFSC code.
  Aadhaar and bank details are returned only to administrators.
- `GET /api/employees/` returns enabled, non-deleted employee profiles to
  administrators and employees granted Employee Mgmt access. Granted employees
  cannot view administrator accounts. Use `?status=disabled` for disabled
  accounts or `?status=deleted` for deleted accounts.
- `GET /api/employees/<id>/` returns an employee profile to administrators and
  employees granted Employee Mgmt access; granted employees cannot view
  administrator accounts.
- `PATCH /api/employees/<id>/` updates an employee profile; `DELETE` on the same
  route moves the account to Deleted employees and disables its login without
  removing its data. These operations are available to administrators and
  employees granted Employee Mgmt access, except that only administrators can
  change roles or grant/revoke Employee Mgmt access.
- `POST /api/employees/<id>/restore/` restores a deleted profile to All
  employees and enables login. Administrators and employees granted Employee
  Mgmt access can restore records, except administrator accounts are only
  manageable by administrators.
  Creation and update requests may include `office_location_id` and
  `department_id`; the employee forms require both selections.
  Employment details and contact fields may be set or updated through the same
  create and edit forms. Date of leaving is optional for current employees.
- `POST /api/employees/<id>/reset-password/` lets administrators and employees
  granted Employee Mgmt access set a new password by sending `password` and
  `confirm_password`.
- `PATCH /api/employees/<id>/login-access/` lets administrators and employees
  granted Employee Mgmt access enable or disable sign-in with
  `{ "is_active": true | false }`. Disabled accounts appear under Disabled users;
  users cannot disable their own login.
- `GET /api/admin/employee-management-events/` is administrator-only and lists
  employee creation, login enabling/disabling, restoration, and deletion events,
  including the target employee ID/name, the acting employee ID/name, and event
  time. Optional `from_date` and `to_date` parameters filter by event date.

Administrators can grant Employee Mgmt access when creating or editing an
employee. This adds an Employee Mgmt navbar menu for All employees, Disabled
users, and Deleted Employees. Login history and organization-option management
remain administrator-only. Employee activity is available separately to
administrators and records employee creation, login enabling/disabling,
restoration, and deletion.

Administrators can separately grant Inventory Mgmt and Sales access to
employees. Sales entries are available at `GET`/`POST /api/sales/` and
`GET`/`PATCH`/`DELETE /api/sales/<id>/`; use `GET /api/sales-assignees/` to
populate the CRE selector. Administrators manage plans using `GET`/`POST
/api/sales-plans/` and `PATCH`/`DELETE /api/sales-plans/<id>/`. Plans include a
name, INR amount, and duration in months. Existing plan durations are converted
from days to months, rounding up. Sales entry amount and expiry date are filled
from the chosen plan and sale date, with expiry dates clamped to the last day of
shorter months. Payment statuses are Paid, Unpaid, Partial, and Refund. Entries
record received and refunded amounts separately; partial payments require a
positive amount below the plan price, and refunds require a positive refund not
greater than the amount originally received. The Accounts Mgmt section
separates sales, partial payments, and refunds, with daily, weekly, monthly,
and yearly payment summaries based on the sale date. Refund summaries show
refund outflows, while the other summaries show net receipts. Deleting a sales
entry moves it to the Deleted tab, where it can be restored.

Run `python manage.py migrate` after updating the backend. Administrators can
manage office-location, department, and item-type choices from the
organization-options dialog, and sales plans from the Sales section.
