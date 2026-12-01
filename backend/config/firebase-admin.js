const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

let serviceAccount;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else {
  const keyPath = [
    "/etc/secrets/serviceAccountKey.json",
    path.join(__dirname, "../serviceAccountKey.json"),
  ].find((p) => fs.existsSync(p));
  if (!keyPath) throw new Error("Firebase key not found");
  serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf8"));
}

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };