require("dotenv").config();

const app = require("./app");

const port = Number.parseInt(process.env.PORT || "4000", 10);

if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET is not set");
}

app.listen(port, "0.0.0.0", () => {
  console.log(`API listening on http://0.0.0.0:${port}`);
});
