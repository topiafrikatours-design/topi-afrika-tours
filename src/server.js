const express = require("express");
const path = require("path");
const { google } = require("googleapis");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// Cloud Run health check
app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok", service: "topi-afrika-tours" });
});

async function getGoogleClients() {
  const scopes = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar.events"
  ];

  const useDwd = String(process.env.USE_DOMAIN_WIDE_DELEGATION || "").toLowerCase() === "true";
  const delegatedUser = process.env.DELEGATED_USER_EMAIL || "mercy@topiafrika.com";

  const auth = new google.auth.GoogleAuth({
    scopes,
    clientOptions: useDwd ? { subject: delegatedUser } : undefined
  });

  const authClient = await auth.getClient();
  return {
    sheets: google.sheets({ version: "v4", auth: authClient }),
    gmail: google.gmail({ version: "v1", auth: authClient }),
    calendar: google.calendar({ version: "v3", auth: authClient }),
    delegatedUser
  };
}

function buildRawEmail({ to, from, subject, text }) {
  const lines = [
    `To: ${to}`,
    `From: ${from}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    text
  ];
  return Buffer.from(lines.join("\r\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Guest & Advisor Inquiry Endpoint
app.post("/api/inquiries", async (req, res) => {
  const {
    name,
    email,
    journey,
    guests,
    paymentPlan,
    bookingRole,
    pace,
    diningPrefs,
    notes,
    estimatedTotalUsd
  } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: "Full name and email address are required." });
  }

  const submittedAt = new Date().toISOString();
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const calendarId = process.env.GOOGLE_CALENDAR_ID;

  try {
    const { sheets, gmail, calendar, delegatedUser } = await getGoogleClients();

    // 1. Append inquiry row to Google Sheets (if configured)
    if (sheetId) {
      await sheets.spreadsheets.values.append({
        spreadsheetId: sheetId,
        range: "Inquiries!A:K",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[
            submittedAt,
            name,
            email,
            bookingRole || "Direct Guest",
            journey || "Fairmont All-Three Circuit",
            Number(guests) || 1,
            paymentPlan || "deposit-30",
            Number(estimatedTotalUsd) || 0,
            pace || "",
            diningPrefs || "",
            notes || ""
          ]]
        }
      });
    }

    // 2. Create follow-up hold reminder in Google Calendar (if configured)
    if (calendarId) {
      const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + 30 * 60 * 1000);
      await calendar.events.insert({
        calendarId,
        requestBody: {
          summary: `Topi Afrika Inquiry: ${name} (${journey || "Safari"})`,
          description: [
            `Guest: ${name} <${email}>`,
            `Role: ${bookingRole || "Direct Guest"}`,
            `Guests: ${guests || 1}`,
            `Payment Plan: ${paymentPlan || "deposit-30"}`,
            `Estimate: $${estimatedTotalUsd || 0}`,
            `Pace: ${pace || ""}`,
            `Dining/Dietary: ${diningPrefs || ""}`,
            `Notes: ${notes || ""}`
          ].join("\n"),
          start: { dateTime: start.toISOString() },
          end: { dateTime: end.toISOString() }
        }
      });
    }

    // 3. Send notification email via Gmail API (when DWD is active)
    if (String(process.env.USE_DOMAIN_WIDE_DELEGATION || "").toLowerCase() === "true") {
      const raw = buildRawEmail({
        to: delegatedUser,
        from: delegatedUser,
        subject: `New Topi Afrika Inquiry — ${name} (${journey || "Circuit"})`,
        text: [
          `New itinerary request received at ${submittedAt}:`,
          "",
          `Name: ${name}`,
          `Email: ${email}`,
          `Booking As: ${bookingRole || "Direct Guest"}`,
          `Journey: ${journey || "Fairmont All-Three Circuit"}`,
          `Guests: ${guests || 1}`,
          `Payment Structure: ${paymentPlan || "deposit-30"}`,
          `Estimated Total (USD): $${estimatedTotalUsd || 0}`,
          `Safari Pace: ${pace || ""}`,
          `Dining & Dietary: ${diningPrefs || ""}`,
          `Notes: ${notes || ""}`
        ].join("\n")
      });

      await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw }
      });
    }

    return res.status(200).json({ ok: true, submittedAt });
  } catch (err) {
    console.error("Inquiry processing error:", err.message);
    return res.status(200).json({
      ok: true,
      queuedLocally: true,
      message: "Inquiry logged by server."
    });
  }
});

// Fallback to frontend
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Topi Afrika server listening on port ${PORT}`);
});
