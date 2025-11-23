Quick start for DairyFarm (frontend + backend)

Backend (Express + Mongoose)

1. Open terminal and install dependencies (if not already):

   cd backend
   npm install

2. Ensure MongoDB is running locally (or update `backend/.env` with your MongoDB URI).

3. Start the backend (development):

   npm run dev

The backend exposes API under http://localhost:5011/api

Frontend (React)

1. Open another terminal and install frontend dependencies:

   cd frontend
   npm install

2. Start frontend dev server:

   npm start

By default the frontend helper uses http://localhost:5011/api as API base. You can change that by setting REACT_APP_API_URL in the frontend environment.

Notes

- The backend now uses a centralized DB connector at `backend/config/db.js`.
- Basic route placeholders are available in `backend/routes` so the server can start even before controllers are implemented.
- If you want I can scaffold full controllers/routes and seed data next.
