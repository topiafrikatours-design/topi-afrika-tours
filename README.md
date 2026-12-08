# TOPI AFRIKA - A Premier Hospitality & Travel Company

Full-stack web application and itinerary inquiry platform for **Topi Afrika**, anchored by the **Fairmont Kenya All-Three Circuit Series** (*Fairmont The Norfolk* in Nairobi, *Fairmont Mount Kenya Safari Club* in Nanyuki, and *Fairmont Mara Safari Club* in the Maasai Mara) and deployed automatically to **Google Cloud Run** via GitHub Actions.

---

## Key Features

- **Fairmont Kenya All-Three Circuit Showcase:** Dedicated multi-stop presentation across Nairobi, Mount Kenya, and the Maasai Mara.
- **Curated Journeys & Filtering:** Interactive itinerary filtering across Circuit, Wildlife & Bush, and Private Dining routes.
- **Modern Hospitality Craft:**
  - **Structured Trip Payments:** Live deposit and balance calculator (30% deposit, 50/50 split, or full settlement).
  - **Pre-Arrival Guest Profile:** Captures safari pacing, dietary preferences, and reserved dining requests.
  - **Travel Advisor Desk:** Dedicated mode for independent travel advisors and concierge planners.
- **Google Cloud & Workspace Integration (`src/server.js`):**
  - Static editorial frontend served from `public/index.html`.
  - Health check endpoint at `/healthz`.
  - Inquiry capture endpoint at `POST /api/inquiries` wired to **Google Sheets**, **Gmail**, and **Google Calendar**.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml        # CI/CD pipeline deploying main branch to Cloud Run
├── public/
│   └── index.html            # Responsive luxury frontend & interactive trip planner
├── src/
│   └── server.js             # Express server, static host, and Google Workspace APIs
├── package.json              # Node.js dependencies and start script
└── README.md                 # Project documentation
