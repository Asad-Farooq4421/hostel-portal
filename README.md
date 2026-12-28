# Hostel Room Allotment and Fee Portal

CSC337 Advanced Web Technologies, lab project.
Students apply for a hostel room and see their fees. The warden approves applications, manages rooms and records fees.

**Built with:** Node.js, Express, MongoDB, Mongoose, JWT, Angular, TypeScript

## Run it

You need Node.js 22.12 or newer and MongoDB running on your computer.

**The quick way (Windows)**
1. Double-click `setup.bat` once.
2. Double-click `start.bat` every time you want to run the project.
3. Open http://localhost:4200

**The manual way**, using two terminals:

```
cd server
npm install
npm run seed
npm run dev
```

```
cd client
npm install
npm start
```

The server needs a settings file, `server/.env`. `setup.bat` creates it. If you use the manual way, copy `server/.env.example` to `server/.env` before `npm run seed`. Then change `JWT_SECRET` in it to any long random text.

## Put it online (Vercel)

`vercel.json` builds the Angular website and `api/index.js` runs the backend, so both share one address. The database is a free MongoDB Atlas cluster.

1. Import the repository in Vercel. Leave the root directory and build settings as they are.
2. Add two environment variables: `MONGO_URI` (the Atlas address, ending in `/hostel_portal`) and `JWT_SECRET` (any long random text).
3. Deploy. The sample data is added once from your own computer by running `npm run seed` with `MONGO_URI` set to the Atlas address.

## Logins

| Who | Email | Password | Good for showing |
|---|---|---|---|
| Warden | warden@hostel.pk | Warden@123 | Dashboard, approving, rooms, fees |
| Student without a room | asad@hostel.pk | Student@123 | Applying for a room |
| Student with a room | hamza@hostel.pk | Student@123 | My room, my fees |

`npm run seed` deletes everything and puts the sample data back. Use it before a demo.

## Test it

Start the server, then in a second terminal run `npm test` inside `server`. It checks 40 rules and resets the sample data.

## API

Everything except register and login needs a token in the header: `Authorization: Bearer <token>`

| Method | Address | Who | What it does |
|---|---|---|---|
| POST | /api/auth/register | Anyone | Create a student account |
| POST | /api/auth/login | Anyone | Log in and get a token |
| GET | /api/auth/me | Logged in | My details |
| GET | /api/rooms | Logged in | All rooms |
| GET | /api/rooms/:id/residents | Warden | Who holds a bed in a room |
| POST | /api/rooms | Warden | Add a room |
| PUT | /api/rooms/:id | Warden | Edit a room |
| DELETE | /api/rooms/:id | Warden | Delete a room that was never used |
| GET | /api/applications | Logged in | Student: own. Warden: all |
| POST | /api/applications | Student | Apply for a room |
| DELETE | /api/applications/:id | Student | Cancel a pending application |
| PUT | /api/applications/:id/status | Warden | Approve, reject, check in, check out |
| GET | /api/fees | Logged in | Student: own. Warden: all |
| POST | /api/fees | Warden | Add a monthly fee |
| PUT | /api/fees/:id/pay | Warden | Mark a fee paid |
| DELETE | /api/fees/:id | Warden | Delete an unpaid fee |
| GET | /api/stats | Warden | Numbers for the dashboard |
