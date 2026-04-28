const path = require("path");
const dotenv = require("dotenv");

let loaded = false;

function loadEnv() {
  if (loaded) return;
  const nodeEnv = process.env.NODE_ENV || "development";
  const envFile = `.env.${nodeEnv}`;
  const envPath = path.resolve(__dirname, "../../", envFile);
  dotenv.config({ path: envPath });
  dotenv.config();
  loaded = true;
}

module.exports = { loadEnv };
