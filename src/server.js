require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const validateRoutes = require("./routes/validate");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// API routes
app.use("/api", validateRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Configuration Validator running on http://localhost:${PORT}`);
});
