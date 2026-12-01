const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const keyPath = [
  "/etc/secrets/serviceAccountKey.json",
  path.join(__dirname, "../serviceAccountKey.json"),
].find((p) => fs.existsSync(p));

if (!keyPath) throw new Error("serviceAccountKey.json not found");
const serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf8"));

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };