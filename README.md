# SwiftParcel – Courier Booking & Tracking System

SwiftParcel is a full-stack courier booking and parcel tracking application built for the **ITUE301 Advanced Web Development Frameworks (SET A)** practical examination using the MERN stack (MongoDB, Express.js, React with Vite, and Node.js).

---

## 1. Technology Stack

- **Frontend:** React 19, Vite, React Router DOM, Context API, Fetch API, Custom Responsive CSS
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB (Mongoose ODM)
- **Caching & Async Events:** `node-cache` (60s TTL), Node.js `EventEmitter`

---

## 2. Features & Modules

- **Role-Based Authentication:** Customer registration (`POST /api/v1/auth/register` always assigns `customer` role), login with `bcryptjs` password verification, and 1-hour JWT authentication (`authGuard` + `authorize(...roles)`).
- **Parcel Booking & Pricing Rule:** Live render-time charge estimate and server-enforced pricing:
  - `charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))`
  - Rejects inactive or missing hubs, enforces weight limits (`0.1–30 kg`), and generates unique `SWP-YYMMDD-XXXXXX` tracking IDs.
- **Parcel Tracking & Cancellation:** Customer parcel history (`/my-parcels`) sorted newest first, client-side status filter dropdown, and cancellation allowed only when status is `booked`.
- **Agent Operations Panel (`/agent`):** Lazy-loaded via `React.lazy` and `Suspense`, restricted to `agent` users; supports toggling hub operational status (`PATCH /api/v1/hubs/:id`) and forward-only parcel status progression (`booked → in-transit → out-for-delivery → delivered`).
- **Hub Caching (`node-cache`):** Caches `GET /api/v1/hubs` for 60 seconds with `X-Cache: HIT/MISS` headers and automatic cache invalidation on `PATCH /api/v1/hubs/:id`.
- **Asynchronous Notifications (`EventEmitter`):** Emits `parcel-booked` on booking creation and processes a non-blocking 2-second simulated SMS/email notification in `notificationListener.js`.

---

## 3. Environment Variable Setup

### Backend (`backend/.env`)
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_your_secret
```
*(Template available in `backend/.env.example`)*

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
```
*(Template available in `frontend/.env.example`)*

---

## 4. MongoDB Setup

1. Ensure MongoDB is running locally on `127.0.0.1:27017` (or set `MONGO_URI` in `backend/.env` to your MongoDB Atlas URI).
2. On server startup, `backend/seed.js` automatically seeds 4 hubs (including 1 inactive hub: `Pune Maintenance Hub`) and two demo accounts if not already present:
   - **Customer:** `customer@swiftparcel.com` / `password123`
   - **Agent:** `agent@swiftparcel.com` / `password123`
3. You can also run seeding manually:
   ```bash
   cd backend
   npm run seed
   ```

---

## 5. Backend Installation & Run Instructions

```bash
cd backend
npm install
npm start
```
The Express server runs on `http://localhost:5000`.

---

## 6. Frontend Installation & Run Instructions

```bash
cd frontend
npm install
npm run dev
```
The React (Vite) app runs on `http://localhost:5173`.

---

## 7. API Endpoint List

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (`role` forced to `customer`), returns 1h JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user with bcrypt and return 1h JWT |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached 60s via `node-cache`, returns `X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent / Admin | Update hub fields/operational status and invalidate hub cache |
| `POST` | `/api/v1/parcels` | Authenticated | Book a parcel (validates active hub, computes charge, emits `parcel-booked`) |
| `GET` | `/api/v1/parcels/my` | Authenticated | Fetch logged-in customer's parcels (populated, sorted newest first) |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner / Staff | Cancel a parcel if current status is `booked` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent / Admin | Advance parcel status strictly forward (`booked → in-transit → out-for-delivery → delivered`) |

---

## 8. Richardson Maturity Model Level & Justification

SwiftParcel implements **Richardson Maturity Model Level 2**:
- **Level 1 (Resources):** Endpoints are organized around distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`).
- **Level 2 (HTTP Verbs & Status Codes):** Uses semantically appropriate HTTP methods (`GET` for retrieval, `POST` for creation, `PATCH` for partial state updates) and standard HTTP status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`).
- It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia navigation links.

---

## 9. Before / After Lazy-Loading Bundle Size (Vite Production Build)

Measured using `npm run build` (`vite build`) on `frontend/`:

| Build | Main JS Bundle Size | AgentPanel Chunk |
| :--- | :--- | :--- |
| **Before lazy loading** (eager import) | `277.33 kB` (`86.53 kB` gzip) | Bundled inside `index.js` (`0 kB` separate) |
| **After lazy loading** (`React.lazy` + `Suspense`) | `274.79 kB` (`86.52 kB` gzip) | `4.47 kB` (`1.57 kB` gzip) in `AgentPanel-B0LBpARp.js` |

Customers who only visit `/login`, `/book`, and `/my-parcels` never download the `AgentPanel` chunk unless they navigate to `/agent`.

---

## 10. Cache MISS / HIT Timing Measurements

Measured against the running Express + MongoDB server on `GET /api/v1/hubs` (cache invalidated via `PATCH /api/v1/hubs/:id` between MISS runs):

| Request | 3 Measurements (ms) | Average (ms) |
| :--- | :--- | :--- |
| **MISS** (`X-Cache: MISS`, MongoDB query) | `32.76 ms`, `30.17 ms`, `38.68 ms` | **`33.87 ms`** |
| **HIT** (`X-Cache: HIT`, `node-cache` memory) | `4.71 ms`, `4.80 ms`, `3.10 ms` | **`4.20 ms`** |

In-memory caching reduced hub fetch response time by **~87.6%** (`33.87 ms` down to `4.20 ms`).

---

## 11. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

If the SwiftParcel Express backend is scaled horizontally to **3 independent Node.js instances** behind a round-robin load balancer:

1. **Problem with `node-cache` (In-Memory Per-Process Cache):**
   - Each Express instance maintains its own private `node-cache` in RAM.
   - If an agent updates a hub on **Instance 1** (`PATCH /api/v1/hubs/:id`), only Instance 1 invalidates its local cache. **Instances 2 and 3** continue serving stale hub data for up to 60 seconds, causing inconsistent hub availability across users (e.g., an inactive hub still appearing active).
   - **Solution:** Replace `node-cache` with a centralized, shared cache store such as **Redis**. All 3 instances read from and invalidate the same Redis key (`all_hubs`), ensuring immediate consistency across every server.

2. **Problem with In-Process `EventEmitter`:**
   - Node.js `EventEmitter` only dispatches events inside the single Node process where `.emit()` was called.
   - Events cannot be balanced, retried, or consumed by dedicated worker instances, and if the emitting instance crashes during the 2-second async notification, the notification is permanently lost.
   - **Solution:** Replace in-process `EventEmitter` with a durable, shared message broker/queue such as **RabbitMQ** (or **Redis + BullMQ** / **Kafka**). The API server publishes a `parcel-booked` message to the queue and returns `201` immediately, while independent notification worker processes consume, retry on failure, and scale separately.
