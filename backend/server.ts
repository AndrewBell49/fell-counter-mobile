import "./lib/env"
import express from "express"
import stravaRouter from "./strava/index"
import cors from "cors"
import { startDescriptionScheduler } from "./lib/jobs/descriptionScheduler"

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

const PORT = Number(process.env.PORT) || 3000
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  startDescriptionScheduler()
})
