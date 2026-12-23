import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { db } from "./firebaseConfig.js";

export const LOG_COLLECTION = "audit_logs";

async function getPublicIP() {
  const cachedIP = sessionStorage.getItem("soc_client_ip");
  if (cachedIP) return cachedIP;

  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    sessionStorage.setItem("soc_client_ip", data.ip);
    return data.ip;
  } catch {
    return "unavailable";
  }
}

export async function logSecurityEvent({
  actor = {},
  action,
  status,
  resource = "system",
  diff = null,
  mitre = null,
  metadata = {}
}) {
  try {
    const sourceIp = await getPublicIP();

    const logEntry = {
      timestamp: serverTimestamp(),
      client_time: new Date().toISOString(),
      source_ip: sourceIp,
      user_agent: navigator.userAgent,
      actor: {
        uid: actor.uid || "anonymous",
        email: actor.email || "unknown",
        role: actor.role || "unauthenticated"
      },
      event: {
        action,
        status,
        resource
      },
      diff,
      mitre_attack: mitre,
      metadata
    };

    await addDoc(collection(db, LOG_COLLECTION), logEntry);
    return logEntry;
  } catch (err) {
    console.error("SOC Logger Error:", err);
    return null;
  }
}
