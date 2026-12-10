# StudentHub — MongoDB Edition

This is the StudentHub frontend with its original HTML/CSS design retained and connected to an Express + MongoDB backend.

## Features connected to MongoDB

- Student registration (passwords are hashed with bcrypt)
- Student login (JWT session token)
- Browse items shared by all registered students
- Create item listings
- Browse study materials shared by students
- Share study material links
- Submit and view your own item requests
- Sort items and study resources by newest, oldest or name
- Refresh dashboard data without reloading the page
- Optional dark theme (saved on the current device)
- Live character counters and polished form feedback
- Responsive layouts and refined hover, focus and reduced-motion states

## Setup (Windows + VS Code)

### 1. Install Node.js
Install the current Node.js LTS release if `node -v` does not work.

### 2. Open this folder in VS Code
Open the folder that contains `package.json` and `server.js` (not its parent folder).

### 3. Create your private `.env` file
In the VS Code terminal, run:

```powershell
Copy-Item .env.example .env
```

Open `.env`. Replace the full value after `MONGODB_URI=` with the connection string copied from MongoDB Atlas → your cluster → Connect → Drivers → Node.js. Keep the database name `studenthub` in the URI. Replace `<db_password>` with the password for the Atlas **database user**, not your MongoDB website sign-in password.

If the password contains characters such as `@`, `:`, `/`, `?`, `#`, `[`, `]` or `%`, URL-encode those characters in the password portion of the URI. Do not add spaces or line breaks to the URI.

Set `JWT_SECRET` to a private random string of at least 32 characters. Leave `PORT=3000` unchanged. Save `.env` with Ctrl+S.

### 4. Check Atlas network access
In MongoDB Atlas → Security → Network Access, add your current IP address. For a class demo, use the Atlas option to add your current IP; avoid allowing access from everywhere unless you understand the risk. In Database Access, confirm the database user exists and has read/write access to the target database.

### 5. Install packages and run
In the VS Code terminal (inside the folder containing `package.json`):

```powershell
npm install
npm start
```

Wait for:

```text
MongoDB connected successfully.
StudentHub is running at http://localhost:3000
```

Open **http://localhost:3000** in Chrome. Do not use Live Server for this version; the Express server serves the pages and API together.

## Interface improvements

The refreshed dashboard includes a more refined visual system, responsive controls, quick refresh, local light/dark theme preference, sorting controls and live character guidance. These are frontend enhancements and do not require additional npm packages or database migrations.

## Important

- Never share or upload your `.env` file. It contains your database password and signing secret.
- If Atlas reports `bad auth`, reset the Atlas database user's password, update only the password part of `MONGODB_URI`, save `.env`, then restart the server.
- If Atlas reports a network/timeout error, check Network Access and your internet connection.
- The server cannot connect to your private Atlas cluster until you enter your own connection string and database-user password in `.env`. No password is included in this ZIP.
