import express from "express";
import cors from "cors";
import "dotenv/config";
import routes from "../routes/route.js";
import ErrorHandler from "../middlewares/error.js";

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin: true,
  }),
);

app.use(express.json());
app.get("/", (req, res) => {
  res.json({ status: "ok" });
});
app.use(routes);
app.use(ErrorHandler);

export default app;
