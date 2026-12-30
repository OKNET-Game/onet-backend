import express from "express";
import cors from "cors";
import "dotenv/config";
import routes from "./src/routes/route.js";
import ErrorHandler from "./src/middlewares/error.js";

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

if (!process.env.VERCEL) {
  const host = process.env.HOST || "0.0.0.0";
  const port = process.env.PORT || 3000;

  app.listen(port, () => {
    console.log(`Server berjalan di http://${host}:${port}`);
  });
}

export default app;
