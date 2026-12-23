# 🛡️ CRM Pro — Real-Time Sales Pipeline Dashboard with SOC-Style Security Monitoring

![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-ES6+_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-Analytics-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)

> **🚀 Live Application:** [https://crm-dashboard-three-nu.vercel.app](https://crm-dashboard-three-nu.vercel.app)

A serverless, DOM-driven **Single Page Application (SPA)** built without heavy frontend frameworks to demonstrate strong foundational web engineering alongside enterprise-style **Access Governance**, **Just-In-Time (JIT) Privilege Elevation**, and **Automated Insider-Threat Detection**.

Designed as a security-focused business application, CRM Pro pairs real-time sales pipeline management with SOC-style audit logging, automated policy enforcement, and SIEM-ready telemetry. Deployed automatically via **Vercel** with build-time environment variable injection so Firebase configuration stays out of the public repository.

---

## 📑 Table of Contents

1. [Live Demo](#-live-demo)
2. [Problem Statement & Solution](#-problem-statement--solution)
3. [System Architecture](#-system-architecture)
4. [Role-Based Access Control (RBAC) Matrix](#-role-based-access-control-rbac-matrix)
5. [Security & Threat-Response Workflows](#-security--threat-response-workflows)
6. [Core CRM & Analytics Features](#-core-crm--analytics-features)
7. [Firestore Database Schema](#-firestore-database-schema)
8. [Tech Stack](#-tech-stack)
9. [Project Structure](#-project-structure)
10. [Deployment (Vercel & Environment Variables)](#-deployment-vercel--environment-variables)
11. [Getting Started (Local Setup)](#-getting-started-local-setup)
12. [Technical Challenges Overcome](#-technical-challenges-overcome)
13. [SOC & SIEM Roadmap](#-soc--siem-roadmap)
14. [License](#-license)

---

## 🌐 Live Demo

| Resource | Link / Details |
| :--- | :--- |
| **Production App (Vercel)** | [https://crm-dashboard-three-nu.vercel.app](https://crm-dashboard-three-nu.vercel.app) |
| **Source Repository** | [https://github.com/hafza1912/CRM-DASHBOARD](https://github.com/hafza1912/CRM-DASHBOARD) |
| **Deployment Pipeline** | Automated GitHub (`main`) → Vercel builds |

---

## 🎯 Problem Statement & Solution

| Challenge | Traditional CRM / Spreadsheets | CRM Pro Solution |
| :--- | :--- | :--- |
| **Data Silos & Lag** | Manual updates and version conflicts across spreadsheets. | Real-time Cloud Firestore `onSnapshot` synchronization across active clients. |
| **Over-Privileged Users** | Employees retain permanent edit access to sensitive deal values. | **Just-In-Time (JIT)** access: employees request field-specific, time-limited edit windows. |
| **Insider Threats** | Unauthorized edits go unnoticed until periodic audits. | Automated field-diffing blocks unauthorized changes, revokes access, flags the account, and alerts Admins in real time. |
| **Lack of Auditability** | No structured trail of who requested or modified data. | Dedicated Audit Logs & Security Alerts dashboards with structured JSON logging (`securityLoggers.js`) and `.csv` exports. |
| **Hardcoded Config in Git** | Firebase credentials committed directly into public repositories. | `firebaseConfig.js` is excluded via `.gitignore` and generated at build time on Vercel from Environment Variables. |

---

## 🏗️ System Architecture

```text
+----------------------------------------------------------------------+
|                CI/CD & BUILD LAYER (GitHub -> Vercel)                |
|  GitHub Repo (no firebaseConfig.js)                                  |
|    -> Vercel runs: node generate-config.js                           |
|    -> Reads 6 FIREBASE_* Env Vars & outputs firebaseConfig.js        |
|    -> Serves static root (Output Directory: .) over HTTPS            |
+----------------------------------+-----------------------------------+
                                   | Serves SPA
                                   v
+----------------------------------------------------------------------+
|                   CLIENT (Browser - Vanilla JS SPA)                  |
|  +--------------+  +-------------------+  +-----------------------+  |
|  |  UI / Views  |  |  RBAC & JIT Timer |  |  Threat Detection &   |  |
|  |  (DOM SPA)   |  |  (Countdown Lock) |  |  Field-Diff Engine    |  |
|  +------+-------+  +---------+---------+  +-----------+-----------+  |
|         |                    |                        |              |
|         +--------------------+------------------------+              |
|                              v                                       |
|             +---------------------------------+                      |
|             |  firebaseConfig.js (Long-Poll)  |                      |
|             |  securityLoggers.js (SOC JSON)  |                      |
|             +----------------+----------------+                      |
+------------------------------+---------------------------------------+
                               | HTTPS / Long-Polling
                               v
+----------------------------------------------------------------------+
|                   GOOGLE FIREBASE (Serverless BaaS)                  |
|  +--------------------------+    +--------------------------------+  |
|  |  Firebase Authentication |    |         Cloud Firestore        |  |
|  |  * Email / Password      |    |  * clients                     |  |
|  |  * Local Persistence     |    |  * users (roles & cooldowns)   |  |
|  |  * Session Observer      |    |  * permission_logs             |  |
|  +--------------------------+    |  * security_alerts             |  |
|                                  |  * audit_logs (SOC telemetry)  |  |
|                                  +--------------------------------+  |
+----------------------------------------------------------------------+
```

---

## 🔐 Role-Based Access Control (RBAC) Matrix

| Capability / Module | Admin | Employee (Default) | Employee (JIT Approved) | Employee (Flagged / Blocked) |
| :--- | :---: | :---: | :---: | :---: |
| View Dashboard, KPIs & Chart | ✅ | ✅ | ✅ | ✅ |
| Search & Filter Clients | ✅ | ✅ | ✅ | ✅ |
| Add New Client | ✅ | ✅ | ✅ | ✅ |
| Edit Client Records | ✅ (All Fields) | ❌ | ⚠️ (Approved Field Only) | ❌ |
| Delete Client Records | ✅ | ❌ | ❌ | ❌ |
| Export Sales Report (`.csv`) | ✅ | ✅ | ✅ | ✅ |
| Request Temporary Edit Access | N/A | ✅ | N/A | 🚫 (Disabled until cooldown ends) |
| Approve / Reject / Revoke Requests | ✅ | ❌ | ❌ | ❌ |
| View & Export Permission Audit Logs | ✅ | ❌ | ❌ | ❌ |
| View & Export Security Alerts | ✅ | ❌ | ❌ | ❌ |
| Manage Personal Profile | ✅ | ✅ | ✅ | ✅ |

---

## 🚨 Security & Threat-Response Workflows

### 1. Just-In-Time (JIT) Privilege Elevation
1. **Request:** An Employee clicks **🔑 Request Edit Access** and specifies:
   * **Target Field:** `status`, `value`, `contact`, or `company`
   * **Duration:** `1 Min (Test)`, `15 Mins`, `30 Mins`, `1 Hour`, or `24 Hours`
   * **Business Reason:** Free-text justification logged for audit review.
2. **Review:** The Admin's sidebar displays a live pending-request badge. The Admin reviews the justification and clicks **Approve** or **Reject**.
3. **Enforcement:** Upon approval, the Employee receives a real-time toast notification, the **Edit** buttons unlock, and a live countdown timer begins on their role badge. When the timer reaches `0m 00s`, edit access is automatically revoked in Firestore.

### 2. Automated Insider-Threat Detection & Containment
1. **Inspection:** When an Employee submits an edit, the application compares the `before` and `after` values of each field against the `allowedField` stored in their user document.
2. **Containment (On Policy Violation):** If an unauthorized field is modified:
   * **Block:** The Firestore write to `clients` is aborted immediately.
   * **Revoke:** `canEdit` is set to `false` and `editExpiresAt` is cleared.
   * **Flag & Cooldown:** The user's account is marked `isFlagged: true` with a `blockedUntil` timestamp (default: 15 minutes), disabling the **Request Edit Access** button with a live red countdown.
   * **Alert:** An incident document is written to `security_alerts`, triggering a red **🚨 MALICIOUS ACTIVITY** toast on the Admin's dashboard.

---

## 📊 Core CRM & Analytics Features

* **Real-Time Pipeline Analytics:** Live Total Pipeline Revenue counter (formatted in INR `₹`) paired with a **Chart.js** Doughnut Chart displaying dynamic status percentages (`Active`, `Pending`, `Closed`) in both legends and tooltips.
* **Dynamic Search & Filtering:** Instant keystroke filtering by Company Name or Contact Person that dynamically recalculates both the revenue KPI and the Doughnut Chart.
* **Client-Side Reporting (Blob API):** One-click `.csv` export for the Client Directory, Permission Audit Logs, and Security Alerts without requiring a backend export server.
* **Persistent Sessions & Profiles:** Enforced `browserLocalPersistence` keeps users logged in across reloads, and a dedicated **My Profile** view lets users manage Full Name, Phone Number, Designation, Date of Birth, Department, and City.
* **Modern SaaS UI:** Slate color palette, Inter typography, color-coded status pill badges, hoverable tables, modal workflows, and persistent Dark/Light mode via `localStorage`.

---

## 🗄️ Firestore Database Schema

| Collection | Purpose | Key Fields |
| :--- | :--- | :--- |
| **`clients`** | Active sales pipeline records | `company`, `contact`, `status`, `value` |
| **`users`** | User profiles, RBAC roles & JIT state | `fullName`, `email`, `role`, `phone`, `dob`, `designation`, `department`, `city`, `canEdit`, `allowedField`, `editExpiresAt`, `isFlagged`, `blockedUntil` |
| **`permission_logs`** | Audit trail of all JIT access requests | `uid`, `employeeName`, `employeeEmail`, `targetField`, `reason`, `durationMinutes`, `durationLabel`, `status`, `requestedAt`, `reviewedBy`, `reviewedAt`, `expiresAt`, `notified` |
| **`security_alerts`** | Logged malicious-activity incidents | `employeeUid`, `employeeName`, `employeeEmail`, `clientCompany`, `allowedField`, `modifiedFields`, `actionTaken`, `timestamp`, `notifiedAdmin` |
| **`audit_logs`** | Structured SOC-style JSON telemetry | `timestamp` (`serverTimestamp()`), `client_time`, `source_ip`, `user_agent`, `actor{uid, email, role}`, `event{action, status, resource}`, `diff`, `mitre_attack`, `metadata` |

---

## 🛠️ Tech Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Markup & Styling** | HTML5, CSS3 (Variables, Grid, Flexbox) | Semantic SPA views, responsive layout, Dark/Light theming |
| **Logic & Modules** | Vanilla JavaScript (ES6+ Modules) | Zero-framework DOM routing, async/await CRUD, security checks |
| **Data Visualization** | Chart.js (CDN) | Real-time percentage-based pipeline doughnut chart |
| **Authentication** | Firebase Auth (`browserLocalPersistence`) | Email/Password Sign Up, Sign In, persistent sessions across reloads |
| **Database** | Cloud Firestore (NoSQL) | Real-time cloud syncing (`onSnapshot`) & audit storage |
| **Hosting & CI/CD** | Vercel + Node.js build script | Automated HTTPS deploys from GitHub with dynamic config generation |
| **Browser APIs** | `localStorage`, `sessionStorage`, `Blob` | Theme persistence, IP caching, client-side `.csv` exports |
| **External Telemetry** | ipify API (`api.ipify.org`) | Captures client public IP for SOC event enrichment |

---

## 📂 Project Structure

```text
CRM-DASHBOARD/
├── .gitignore          # Excludes firebaseConfig.js from Git version control
├── index.html          # Single-page layout (Auth, Dashboard, Permissions, Security Alerts, Profile, Modals)
├── style.css           # Modern Slate design system, Dark/Light mode variables, badges, modals & animations
├── generate-config.js  # Node build script that generates firebaseConfig.js from Vercel Env Vars
├── securityLoggers.js  # Modular SOC-style structured JSON logger with IP caching & serverTimestamp()
├── script.js           # Core SPA controller, RBAC enforcement, JIT/Block timers, threat detection & Chart.js
└── README.md           # Project documentation
```

*(Note: `firebaseConfig.js` is intentionally omitted from GitHub. It exists locally for development and is generated automatically during each Vercel build.)*

---

## ☁️ Deployment (Vercel & Environment Variables)

This project uses a custom Node build step (`generate-config.js`) on **Vercel** so Firebase configuration values are injected at deploy time rather than stored in source control.

### Vercel Build Configuration

| Vercel Setting | Value | Reason |
| :--- | :--- | :--- |
| **Framework Preset** | `Other` | Static Vanilla JS SPA (no bundler or framework) |
| **Build Command** | `node generate-config.js` | Writes `firebaseConfig.js` from Environment Variables |
| **Output Directory** | `.` | Serves root static files instead of looking for a `public/` folder |

### Required Environment Variables

| Variable Name | Description |
| :--- | :--- |
| `FIREBASE_API_KEY` | Firebase Web API key (client project identifier) |
| `FIREBASE_AUTH_DOMAIN` | Auth domain (`<project>.firebaseapp.com`) |
| `FIREBASE_PROJECT_ID` | Unique Firebase project ID |
| `FIREBASE_STORAGE_BUCKET` | Cloud Storage bucket name |
| `FIREBASE_MESSAGING_SENDER_ID` | Firebase Cloud Messaging sender ID |
| `FIREBASE_APP_ID` | Firebase Web App ID |

### Post-Deploy Step (Firebase Console)
Add your Vercel domain (`crm-dashboard-three-nu.vercel.app`, without `https://`) under **Firebase Console → Authentication → Settings → Authorized domains** so authentication flows work smoothly on the live URL.

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
* A [Firebase](https://console.firebase.google.com/) project with **Authentication (Email/Password)** and **Cloud Firestore** enabled.
* A local HTTP server such as **VS Code Live Server** (required for ES6 `type="module"` imports and Firebase Auth local persistence—avoid opening `index.html` directly via `file:///`).

### Installation & Setup
1. **Clone the repository:**
   ```bash
   git clone [https://github.com/hafza1912/CRM-DASHBOARD.git](https://github.com/hafza1912/CRM-DASHBOARD.git)
   cd CRM-DASHBOARD
   ```
2. **Create `firebaseConfig.js` locally:**
   Because `firebaseConfig.js` is gitignored, create it in the project root with your Firebase project values:
   ```javascript
   import { initializeApp } from "[https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js](https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js)";
   import { initializeFirestore } from "[https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js](https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js)";
   import { getAuth, setPersistence, browserLocalPersistence } from "[https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js](https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js)";

   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_AUTH_DOMAIN",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_STORAGE_BUCKET",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID"
   };

   export const app = initializeApp(firebaseConfig);
   export const auth = getAuth(app);

   setPersistence(auth, browserLocalPersistence).catch((err) => {
     console.error("Auth persistence error:", err);
   });

   export const db = initializeFirestore(app, {
     experimentalForceLongPolling: true,
     useFetchStreams: false
   });
   ```
3. **Launch Locally:**
   Right-click `index.html` in VS Code and select **Open with Live Server** (runs on `http://127.0.0.1:5500`).
4. **Test the Security Workflow:**
   * Sign up as an **Admin** and an **Employee** (in separate browsers or profiles).
   * As the **Employee**, request edit access for **Status** with a **1 Min (Test)** duration and a reason.
   * As the **Admin**, approve the request in **🔐 Permissions & Logs**.
   * As the **Employee**, attempt to edit the **Deal Value** instead of **Status**—observe the edit being blocked, access auto-revoked, account flagged with a cooldown timer, and the real-time alert appearing in the Admin's **🚨 Security Alerts** tab.

---

## 🧩 Technical Challenges Overcome

| Challenge | Root Cause | Solution Implemented |
| :--- | :--- | :--- |
| **Firestore Connection Failures** | Restrictive campus/corporate firewalls blocking standard WebSockets. | Configured `initializeFirestore` with `experimentalForceLongPolling: true` and `useFetchStreams: false`. |
| **Missing User Documents on Approval** | Legacy accounts created manually in Firebase Console lacked a `users/{uid}` document, causing `updateDoc()` to fail. | Replaced `updateDoc()` with `setDoc(..., { merge: true })` to safely upsert user access state. |
| **Login Screen Flash on Reload** | `#login-view` rendered visibly before `onAuthStateChanged` resolved. | Defaulted `#login-view` to `display: none` and explicitly enforced `browserLocalPersistence`. |
| **Keeping Config Out of Public Git** | GitHub Secret Scanning flagged `apiKey` in the public repository. | Added `firebaseConfig.js` to `.gitignore` and introduced `generate-config.js` to generate it from Vercel Environment Variables at build time. |
| **Vercel `STATIC_BUILD_NO_OUT_DIR` Error** | Adding a custom Build Command made Vercel look for a `public/` output directory by default. | Overrode **Output Directory** to `.` in Vercel Build & Deployment settings to serve root static files directly. |

---

## 🗺️ SOC & SIEM Roadmap

| Status | Feature | Security / SOC Objective |
| :---: | :--- | :--- |
| ✅ | **RBAC & JIT Privilege Elevation** | Enforces Principle of Least Privilege (PoLP) with time-bound access. |
| ✅ | **Automated Malicious-Edit Containment** | Real-time prevention, auto-revocation, and account cooldown flagging. |
| ✅ | **`securityLoggers.js` Telemetry Module** | Structured JSON logging with `serverTimestamp()`, IP, and User-Agent. |
| ✅ | **Vercel Build-Time Env Injection** | Keeps Firebase config off GitHub while maintaining automated CI/CD deploys. |
| 🚧 | **`detectionEngine.js` (MITRE ATT&CK)** | Automated detection for **Brute-Force Logins (T1110)** (5+ failures / 5m) and **Privilege Request Spikes (T1078)** (3+ requests / 10m). |
| 🚧 | **Immutable Firestore Security Rules** | Append-only `audit_logs` (`allow update, delete: if false`) with server-time validation to prevent log tampering. |
| 🚧 | **JSON-Lines (`.jsonl`) Export** | SIEM-native log export format for direct ingestion into **Splunk** or **Wazuh**. |

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
