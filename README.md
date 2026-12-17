# CampusNest — Student Accommodation Finder

**A responsive full-stack web application for discovering student PGs, hostels, and shared accommodation.**

<p align="center">
  <a href="https://campusnest-demo.freehosting.dev/"><strong>Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/77yuvraj77/CampusNest"><strong>Source Code</strong></a>
</p>

> Developed as an individual learning and portfolio project after completing Internshala's Full Stack Web Development with AI training.

---

## 1. Project Overview

Finding suitable accommodation near a college or university can involve searching across multiple websites, comparing rent and facilities, and contacting property providers separately. CampusNest brings the main discovery and enquiry steps into one web application.

Students can browse available accommodation, search and filter listings, view property information, save favourites, and submit enquiries. An administrator can manage property listings and review student enquiries.

**Project type:** Full-stack web application  
**Primary users:** Students and administrators  
**Live application:** [https://campusnest-demo.freehosting.dev/](https://campusnest-demo.freehosting.dev/)

## 2. Problem Statement

Students often need to compare accommodation options based on location, monthly rent, property type, occupancy policy, amenities, and availability. When this information is scattered across different sources, the search process can become time-consuming.

CampusNest provides a central place to browse accommodation listings and contact the relevant provider through an enquiry workflow.

## 3. Project Objectives

- Provide a simple interface for discovering PGs, hostels, and shared rooms.
- Allow students to search listings and narrow results using filters.
- Present useful information about each property in a dedicated details view.
- Support student registration, login, and session-based access.
- Allow signed-in students to save favourite properties and send enquiries.
- Provide an administrator workspace for managing listings and enquiry statuses.
- Apply full-stack concepts involving React, PHP, HTTP/JSON APIs, and relational database operations.

## 4. Main Features

### Student features

- Browse published accommodation listings.
- Search by keyword, city, or locality.
- Filter by property type, occupancy/gender policy, and rent range.
- Open a property details page showing information such as rent, deposit, amenities, available beds, and contact details.
- Register, log in, and log out.
- Save and remove properties from favourites.
- Submit an enquiry for a property.

### Administrator features

- Access the administrator dashboard.
- View summary information about listings and enquiries.
- Create, edit, and archive accommodation listings.
- View student enquiries.
- Update an enquiry's status (new, contacted, or closed).

### Responsive interface

The frontend uses responsive layout techniques and Bootstrap utilities so the application can be used on phone-sized and larger screens.

## 5. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18 | Component-based user interface |
| Routing | React Router 6 | Navigation between application views |
| Styling | HTML5, CSS3, Bootstrap 5 | Structure, responsive layout, and visual styling |
| Icons | Bootstrap Icons | Interface icons |
| Programming | JavaScript (ES modules) | UI behaviour, state, events, and API calls |
| Build tooling | Vite | Frontend development server and production build |
| Backend | PHP 8.1+ | Server-side logic and API endpoints |
| Database access | PDO | PHP-to-MySQL connection and prepared statements |
| Database | MySQL 8+ / compatible MariaDB | Persistent relational data storage |
| Communication | HTTP and JSON | Frontend/backend request and response format |
| Version control | Git and GitHub | Source-code versioning and project hosting |

## 6. System Architecture

CampusNest follows a three-layer architecture.

```mermaid
flowchart TD
    U[Student or Administrator] --> B[Browser]
    B --> R[React Frontend<br/>React Router, Bootstrap, CSS]
    R -->|HTTP requests / JSON| P[PHP Backend API]
    P --> H[Authentication, Validation<br/>and Application Logic]
    H -->|PDO queries| D[(MySQL Database)]
    D --> H
    H -->|JSON response| R
    R --> B
```

### Presentation layer — React

The React frontend displays pages and reusable interface components. It manages UI state, form input, navigation, and user interactions. API functions in `frontend/src/api.js` send requests to the backend using the browser's `fetch` API.

### Application layer — PHP

The PHP backend receives API requests, validates input, checks authentication/authorization where required, performs application logic, and returns JSON responses. Database access is handled through PDO.

### Data layer — MySQL

MySQL stores user accounts, accommodation listings, saved properties, and student enquiries. Foreign keys maintain relationships between related records.

### Typical request cycle

1. A user performs an action in the React interface, such as submitting an enquiry.
2. React calls an API function, which sends an HTTP request to a `/api/...` endpoint.
3. PHP receives the request and checks the relevant input and session/role requirements.
4. PHP uses PDO to execute a database query or transaction.
5. MySQL returns the result to PHP.
6. PHP sends a JSON response to React.
7. React updates the displayed interface based on the response.

## 7. Database Design

The database schema defines four main tables.

| Table | Purpose | Important relationships |
|---|---|---|
| `users` | Stores student and administrator accounts | One user can have many favourites and enquiries |
| `properties` | Stores accommodation listings | One property can be favourited and receive many enquiries |
| `favorites` | Connects users to properties they save | Composite primary key: `user_id`, `property_id` |
| `inquiries` | Stores messages submitted by students for properties | References both `users` and `properties` |

### Relationship summary

- `users` → `favorites`: one-to-many.
- `properties` → `favorites`: one-to-many.
- `users` → `inquiries`: one-to-many.
- `properties` → `inquiries`: one-to-many.

The `favorites` table uses a composite primary key so the same user cannot save the same property more than once. Foreign keys use cascading deletes to keep dependent records consistent when a referenced user or property is removed.

The complete schema is available in [`database/schema.sql`](database/schema.sql).

## 8. API Overview

The frontend communicates with the PHP backend through JSON API endpoints. The main endpoint groups are:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/properties` | List, search, and filter published properties |
| `GET` | `/api/properties/{id}` | Retrieve one property's details |
| `POST` | `/api/auth/register` | Register a student account |
| `POST` | `/api/auth/login` | Authenticate and start a session |
| `POST` | `/api/auth/logout` | End the current session |
| `GET` | `/api/auth/me` | Retrieve the current session user |
| `GET` | `/api/favorites` | Retrieve the signed-in student's favourites |
| `POST` | `/api/favorites` | Save a property |
| `DELETE` | `/api/favorites/{propertyId}` | Remove a favourite |
| `POST` | `/api/inquiries` | Submit a property enquiry |
| `GET` | `/api/admin/summary` | Retrieve administrator dashboard counts |
| `GET`, `POST` | `/api/admin/properties` | List or create properties in the admin workspace |
| `PUT`, `DELETE` | `/api/admin/properties/{id}` | Edit or archive a property |
| `GET` | `/api/admin/inquiries` | Retrieve enquiries for administration |
| `PATCH` | `/api/admin/inquiries/{id}` | Update an enquiry status |

## 9. Repository Structure

```text
CampusNest/
├── frontend/
│   ├── public/
│   │   └── .htaccess
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── .htaccess
│   ├── config.php
│   ├── helpers.php
│   ├── index.php
│   ├── router.php
│   └── seed.php
├── database/
│   └── schema.sql
├── .gitignore
└── README.md
```

## 10. Running the Project Locally

The live demo is already hosted at the link above. The following instructions are for developers who want to run the source code in a local development environment.

### Prerequisites

- PHP 8.1 or newer.
- PHP `pdo_mysql` extension enabled.
- MySQL 8+ or compatible MariaDB.
- Node.js 20+ and npm.

### Step 1 — Clone the repository

```bash
git clone https://github.com/77yuvraj77/CampusNest.git
cd CampusNest
```

### Step 2 — Create and import the database

Create a MySQL database named `campusnest`, then import the schema:

```bash
mysql -u YOUR_DB_USER -p -e "CREATE DATABASE campusnest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u YOUR_DB_USER -p campusnest < database/schema.sql
```

Alternatively, import `database/schema.sql` through a database administration tool such as phpMyAdmin.

### Step 3 — Configure the backend

The backend reads database settings from environment variables:

- `DB_HOST` — database server hostname (default: `127.0.0.1`).
- `DB_PORT` — database port (default: `3306`).
- `DB_NAME` — database name (default: `campusnest`).
- `DB_USER` — database username (default: `root`).
- `DB_PASS` — database password (default: empty).
- `APP_ENV` — `development` or `production`.

Set these values for your own environment. Do not commit production database credentials to GitHub.

### Step 4 — Add sample data

```bash
php backend/seed.php
```

The seed script creates sample properties and demonstration accounts for local testing. Use locally generated credentials and change any default passwords before deploying to a public environment. Do not publish administrator credentials in this repository.

### Step 5 — Start the PHP API

Run from the project root:

```bash
php -S 127.0.0.1:8000 backend/router.php
```

### Step 6 — Install and start the React frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL printed in the terminal. The Vite configuration proxies `/api` requests to the PHP backend on port `8000`.

### Step 7 — Build the frontend for deployment

```bash
cd frontend
npm run build
```

Vite generates the production frontend in `frontend/dist`. A production host must serve the built frontend and route `/api` requests to the PHP backend. Configure the single-page application fallback so frontend routes serve `index.html` while API routes continue to reach PHP.

## 11. Deployment

**Live demo:** [https://campusnest-demo.freehosting.dev/](https://campusnest-demo.freehosting.dev/)

The deployed application uses a PHP-capable hosting environment and a MySQL database. The browser loads the React interface, while the PHP API and MySQL database handle server-side operations and persistent data.

For any deployment, configure the database host, database name, username, and password using the hosting provider's values. The database hostname on shared hosting is not necessarily `localhost`.

## 12. How CampusNest Applies Full-Stack Course Concepts

| Course concept | Application in this project |
|---|---|
| HTML | Semantic document structure, forms, labels, and page content |
| CSS | Responsive styling, layout, spacing, and visual consistency |
| Bootstrap | Grid system, responsive utilities, forms, and UI components |
| JavaScript | Events, state-driven interactions, validation, and data formatting |
| DOM concepts | Understanding how UI updates correspond to changes in application state |
| AJAX / Fetch | Asynchronous communication with backend API endpoints |
| React | Components, props, state, effects, and client-side routing |
| PHP | Request handling, validation, sessions, and server-side application logic |
| DBMS / MySQL | Relational tables, primary keys, foreign keys, indexes, and SQL queries |
| AI-assisted development | Using AI tools as a learning and development aid, with code review and testing by the developer |
| Deployment | Hosting a frontend, PHP backend, and MySQL database for browser access |

## 13. Scope and Future Improvements

CampusNest is a learning/portfolio MVP focused on accommodation discovery and enquiry management. It is not a complete commercial booking platform.

Features intentionally outside the current scope include:

- Online payments and payment processing.
- Confirmed reservations and complex booking workflows.
- Live chat and real-time messaging.
- Maps and turn-by-turn directions.
- Identity-document verification.
- Owner self-service accounts and property-owner dashboards.
- Recommendation or AI matching features.

Possible future improvements include email verification, stronger CSRF protection, rate limiting, audit logs, image upload validation and storage, listing moderation, improved automated tests, and privacy/consent workflows.

## 14. Security Notes

- Never commit live database passwords, private API keys, or production secrets.
- Use HTTPS for deployed environments.
- Use non-root database accounts with only the permissions required by the application.
- Change demonstration passwords before public deployment.
- Keep PHP error display disabled in production and review server logs instead.
- Do not use this learning MVP to collect payments or sensitive identity documents.

## 15. Author

**Yuvraj Singh**  
University of Lucknow  
Project: CampusNest — Student Accommodation Finder

---

*This project was developed for learning and portfolio demonstration as part of full-stack web development practice.*
