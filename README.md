# EquiPay

A group expense tracker. Add a shared cost, split it between everyone in the group, and record payments until each person is settled up. Built with React, Material UI, Express and SQLite.

![A group's expenses](docs/screenshot.png)

This was a student team project for CMPT 370 at the University of Saskatchewan, by Team 20.

## Features

- Create groups and add members
- Split an expense equally, to the exact cent
- Settle all or part of what you owe
- Comment on a group's expenses, and search them by name or date
- See your expense history as a chart

## Running it

You need Node.js 22 or newer. Start the API:

```
cd backend
npm install
npm start
```

Then start the app in a second terminal:

```
cd frontend
npm install
npm start
```

The app is at http://localhost:3000 and the API is at http://localhost:4000. The first start creates a database with a few demo users.

## Tests

Run `npm test` in `backend` or `frontend`.

## What changed in 2026

This is the team's original code, cleaned up before it was published here:

- Shares now add up to the exact total, and the payer keeps their own share
- Payments reduce both what you owe and what the payer is owed, and still work after a restart
- Deleting an expense also deletes its shares
- Expenses with no note now save correctly
- Removed personal email addresses and the old database, and updated `better-sqlite3` to run on current Node
- Added the backend tests

## Known limits

This is a demo. You choose a user from a list, and the API does not check who is calling it.
