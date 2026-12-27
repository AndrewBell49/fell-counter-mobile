import "./lib/env"
import express from "express"
import stravaRouter from "./strava/index"
import cors from "cors"

const app = express()
app.use(express.json())
app.use(
  cors({
    origin: "http://localhost:8081",
    methods: ["GET", "POST"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "ngrok-skip-browser-warning",
    ],
  }),
)
app.set("trust proxy", 1)

app.use("/strava", stravaRouter)

app.listen(3000, () => console.log("Server running on http://localhost:3000"))
