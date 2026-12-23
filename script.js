// ==========================================
// 1. FIREBASE IMPORTS
// ==========================================
import { collection, onSnapshot, addDoc, doc, deleteDoc, setDoc, updateDoc, query, where } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { auth, db } from "./firebaseConfig.js";

const BLOCK_DURATION_MINUTES = 15; // Change to 1 or 2 for quick demo testing

let clients = [];
let permissionLogs = [];
let securityAlerts = [];
let pipelineChart = null;
let currentUser = null;
let currentUserData = null;
let currentUserRole = "employee";
let canEditClients = false;
let allowedEditField = null;
let editExpiresAt = null;
let expiryTimer = null;
let accountBlockedUntil = null;
let blockTimer = null;

let unsubscribeClients = null;
let unsubscribeUserDoc = null;
let unsubscribePermissions = null;
let unsubscribeSecurityAlerts = null;

// ==========================================
// 2. DOM ELEMENTS
// ==========================================
const loginView = document.getElementById('login-view');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const errorMsg = document.getElementById('error-msg');
const signupErrorMsg = document.getElementById('signup-error-msg');

const appView = document.getElementById('app-view');
const dashboardView = document.getElementById('dashboard-view');
const permissionsView = document.getElementById('permissions-view');
const securityView = document.getElementById('security-view');
const profileView = document.getElementById('profile-view');

const navDashboard = document.getElementById('nav-dashboard');
const navPermissions = document.getElementById('nav-permissions');
const navSecurity = document.getElementById('nav-security');
const navProfile = document.getElementById('nav-profile');
const reqCountBadge = document.getElementById('req-count-badge');
const alertCountBadge = document.getElementById('alert-count-badge');

const tableBody = document.getElementById('table-body');
const permissionsTableBody = document.getElementById('permissions-table-body');
const securityTableBody = document.getElementById('security-table-body');
const totalRequestsCountEl = document.getElementById('total-requests-count');
const pendingRequestsCountEl = document.getElementById('pending-requests-count');
const totalAlertsCountEl = document.getElementById('total-alerts-count');
const downloadLogsBtn = document.getElementById('download-logs-btn');
const downloadAlertsBtn = document.getElementById('download-alerts-btn');

const addForm = document.getElementById('add-form');
const totalRevenueEl = document.getElementById('total-revenue');
const themeBtn = document.getElementById('theme-toggle');
const searchInput = document.getElementById('search-input');
const logoutBtn = document.getElementById('logout-btn');
const downloadCsvBtn = document.getElementById('download-csv-btn');

// Request Modal
const openRequestModalBtn = document.getElementById('open-request-modal-btn');
const requestModal = document.getElementById('request-modal');
const requestForm = document.getElementById('request-form');
const closeRequestModalBtn = document.getElementById('close-request-modal-btn');

// Edit Modal
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const closeModalBtn = document.getElementById('close-modal-btn');

// User & Role UI
const userNameEl = document.getElementById('user-name');
const userRoleEl = document.getElementById('user-role');
const userAvatarEl = document.getElementById('user-avatar');
const panelBadgeEl = document.getElementById('panel-badge');
const actionHeaderEl = document.getElementById('action-header');

// Profile Form & Toasts
const profileForm = document.getElementById('profile-form');
const profileSaveMsg = document.getElementById('profile-save-msg');
const toastContainer = document.getElementById('toast-container');

// ==========================================
// 3. TOAST NOTIFICATION HELPER
// ==========================================
function showToast(message, type = "success", duration = 5000) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerText = message;
  toastContainer.appendChild(toast);
  setTimeout(() => { toast.remove(); }, duration);
}

// ==========================================
// 4. THEME TOGGLE & NAVIGATION
// ==========================================
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark-mode');
  themeBtn.innerText = '☀️';
} else {
  themeBtn.innerText = '🌙';
}

themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  if (document.body.classList.contains('dark-mode')) {
    localStorage.setItem('theme', 'dark');
    themeBtn.innerText = '☀️';
  } else {
    localStorage.setItem('theme', 'light');
    themeBtn.innerText = '🌙';
  }
});

document.getElementById('show-signup').addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.style.display = 'none';
  signupForm.style.display = 'flex';
});

document.getElementById('show-login').addEventListener('click', (e) => {
  e.preventDefault();
  signupForm.style.display = 'none';
  loginForm.style.display = 'flex';
});

function switchView(viewName) {
  dashboardView.style.display = viewName === 'dashboard' ? 'block' : 'none';
  permissionsView.style.display = viewName === 'permissions' ? 'block' : 'none';
  securityView.style.display = viewName === 'security' ? 'block' : 'none';
  profileView.style.display = viewName === 'profile' ? 'block' : 'none';

  navDashboard.classList.toggle('active', viewName === 'dashboard');
  navPermissions.classList.toggle('active', viewName === 'permissions');
  navSecurity.classList.toggle('active', viewName === 'security');
  navProfile.classList.toggle('active', viewName === 'profile');
}

navDashboard.addEventListener('click', () => switchView('dashboard'));
navPermissions.addEventListener('click', () => switchView('permissions'));
navSecurity.addEventListener('click', () => switchView('security'));
navProfile.addEventListener('click', () => switchView('profile'));

// ==========================================
// 5. FIREBASE AUTH (SIGN UP, LOGIN, LOGOUT)
// ==========================================
signupForm.addEventListener('submit', async function(event) {
  event.preventDefault();
  signupErrorMsg.style.display = 'none';

  const role = document.getElementById('signup-role').value;
  const fullName = document.getElementById('signup-name').value;
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;
  const phone = document.getElementById('signup-phone').value;
  const dob = document.getElementById('signup-dob').value;
  const designation = document.getElementById('signup-designation').value;

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;

    await setDoc(doc(db, "users", uid), {
      fullName,
      email,
      role,
      phone,
      dob,
      designation,
      department: "",
      city: "",
      canEdit: role === "admin",
      allowedField: role === "admin" ? "all" : null,
      editExpiresAt: null,
      isFlagged: false,
      blockedUntil: null
    });

    signupForm.reset();
  } catch (error) {
    signupErrorMsg.innerText = error.message.replace("Firebase: ", "");
    signupErrorMsg.style.display = 'block';
  }
});

loginForm.addEventListener('submit', async function(event) {
  event.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    errorMsg.style.display = 'none';
    await signInWithEmailAndPassword(auth, email, password);
    loginForm.reset();
  } catch (error) {
    errorMsg.innerText = "Invalid email or password.";
    errorMsg.style.display = 'block';
    loginForm.classList.add('shake');
    setTimeout(() => { loginForm.classList.remove('shake'); }, 400);
  }
});

logoutBtn.addEventListener('click', async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    loginView.style.display = 'none';
    appView.style.display = 'flex';
    switchView('dashboard');
    listenToUserProfile(user);
    listenToClients();
  } else {
    currentUser = null;
    if (expiryTimer) clearInterval(expiryTimer);
    if (blockTimer) clearInterval(blockTimer);
    if (unsubscribeClients) unsubscribeClients();
    if (unsubscribeUserDoc) unsubscribeUserDoc();
    if (unsubscribePermissions) unsubscribePermissions();
    if (unsubscribeSecurityAlerts) unsubscribeSecurityAlerts();
    loginView.style.display = 'flex';
    appView.style.display = 'none';
  }
});

// ==========================================
// 6. REAL-TIME USER PROFILE, ACCESS & BLOCK TIMERS
// ==========================================
function listenToUserProfile(user) {
  if (unsubscribeUserDoc) unsubscribeUserDoc();

  unsubscribeUserDoc = onSnapshot(doc(db, "users", user.uid), (userSnap) => {
    let data = {
      fullName: user.email.split('@')[0],
      email: user.email,
      role: user.email === "admin@company.com" ? "admin" : "employee",
      phone: "",
      designation: "",
      dob: "",
      department: "",
      city: "",
      canEdit: user.email === "admin@company.com",
      allowedField: user.email === "admin@company.com" ? "all" : null,
      editExpiresAt: null,
      isFlagged: false,
      blockedUntil: null
    };

    if (userSnap.exists()) {
      data = { ...data, ...userSnap.data() };
    }

    currentUserData = data;
    currentUserRole = data.role;

    if (expiryTimer) clearInterval(expiryTimer);
    if (blockTimer) clearInterval(blockTimer);

    userNameEl.innerText = data.fullName;
    userRoleEl.innerText = data.designation || (data.role === "admin" ? "Admin" : "Employee");
    userAvatarEl.innerText = data.fullName[0].toUpperCase();

    if (currentUserRole === "admin") {
      canEditClients = true;
      allowedEditField = "all";
      editExpiresAt = null;
      accountBlockedUntil = null;
      panelBadgeEl.innerText = "Admin Panel";
      panelBadgeEl.className = "role-badge badge-admin";
      navPermissions.style.display = "block";
      navSecurity.style.display = "block";
      openRequestModalBtn.style.display = "none";
      actionHeaderEl.style.display = "table-cell";
      listenToAllPermissions();
      listenToSecurityAlerts();
    } else {
      navPermissions.style.display = "none";
      navSecurity.style.display = "none";

      const isFlaggedAndBlocked = data.isFlagged === true && data.blockedUntil && Date.now() < data.blockedUntil;
      const isAccessValid = !isFlaggedAndBlocked && data.canEdit === true && data.editExpiresAt && Date.now() < data.editExpiresAt;

      if (isFlaggedAndBlocked) {
        canEditClients = false;
        allowedEditField = null;
        editExpiresAt = null;
        accountBlockedUntil = data.blockedUntil;
        openRequestModalBtn.style.display = "inline-block";
        openRequestModalBtn.disabled = true;
        openRequestModalBtn.style.opacity = "0.5";
        openRequestModalBtn.style.cursor = "not-allowed";
        actionHeaderEl.style.display = "none";
        startBlockCountdown();
      } else if (isAccessValid) {
        canEditClients = true;
        allowedEditField = data.allowedField || "status";
        editExpiresAt = data.editExpiresAt;
        accountBlockedUntil = null;
        openRequestModalBtn.style.display = "none";
        actionHeaderEl.style.display = "table-cell";
        startExpiryCountdown();
      } else {
        canEditClients = false;
        allowedEditField = null;
        editExpiresAt = null;
        accountBlockedUntil = null;
        panelBadgeEl.innerText = "Employee Panel";
        panelBadgeEl.className = "role-badge badge-employee";
        openRequestModalBtn.style.display = "inline-block";
        openRequestModalBtn.disabled = false;
        openRequestModalBtn.style.opacity = "1";
        openRequestModalBtn.style.cursor = "pointer";
        openRequestModalBtn.innerText = "🔑 Request Edit Access";
        actionHeaderEl.style.display = "none";
      }

      listenToEmployeeNotifications(user.uid);
    }

    document.getElementById('profile-name').value = data.fullName;
    document.getElementById('profile-email').value = data.email;
    document.getElementById('profile-role').value = data.role.toUpperCase();
    document.getElementById('profile-phone').value = data.phone;
    document.getElementById('profile-designation').value = data.designation;
    document.getElementById('profile-dob').value = data.dob;
    document.getElementById('profile-department').value = data.department;
    document.getElementById('profile-city').value = data.city;

    renderTable();
  });
}

function startExpiryCountdown() {
  const updateTimerUI = async () => {
    const remainingMs = editExpiresAt - Date.now();

    if (remainingMs <= 0) {
      clearInterval(expiryTimer);
      canEditClients = false;
      allowedEditField = null;
      editExpiresAt = null;
      editModal.style.display = 'none';
      panelBadgeEl.innerText = "Employee Panel";
      panelBadgeEl.className = "role-badge badge-employee";
      openRequestModalBtn.style.display = "inline-block";
      openRequestModalBtn.disabled = false;
      openRequestModalBtn.style.opacity = "1";
      openRequestModalBtn.style.cursor = "pointer";
      openRequestModalBtn.innerText = "🔑 Request Edit Access";
      actionHeaderEl.style.display = "none";
      renderTable();
      showToast("⏳ Your temporary edit access has expired.", "error");

      if (currentUser) {
        await setDoc(doc(db, "users", currentUser.uid), { canEdit: false, allowedField: null, editExpiresAt: null }, { merge: true });
      }
      return;
    }

    const mins = Math.floor(remainingMs / 60000);
    const secs = Math.floor((remainingMs % 60000) / 1000);
    panelBadgeEl.innerText = `Employee (Edit ${allowedEditField}: ${mins}m ${secs < 10 ? '0' : ''}${secs}s)`;
    panelBadgeEl.className = "role-badge badge-employee";
  };

  updateTimerUI();
  expiryTimer = setInterval(updateTimerUI, 1000);
}

function startBlockCountdown() {
  const updateBlockUI = async () => {
    const remainingMs = accountBlockedUntil - Date.now();

    if (remainingMs <= 0) {
      clearInterval(blockTimer);
      accountBlockedUntil = null;
      panelBadgeEl.innerText = "Employee Panel";
      panelBadgeEl.className = "role-badge badge-employee";
      openRequestModalBtn.disabled = false;
      openRequestModalBtn.style.opacity = "1";
      openRequestModalBtn.style.cursor = "pointer";
      openRequestModalBtn.innerText = "🔑 Request Edit Access";
      showToast("✅ Your account restriction has been lifted.", "info");

      if (currentUser) {
        await setDoc(doc(db, "users", currentUser.uid), {
          isFlagged: false,
          blockedUntil: null
        }, { merge: true });
      }
      return;
    }

    const mins = Math.floor(remainingMs / 60000);
    const secs = Math.floor((remainingMs % 60000) / 1000);
    const timeStr = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

    panelBadgeEl.innerText = `🚩 Account Flagged (Blocked: ${timeStr})`;
    panelBadgeEl.className = "role-badge badge-flagged";
    openRequestModalBtn.innerText = `🚫 Blocked (${timeStr})`;
  };

  updateBlockUI();
  blockTimer = setInterval(updateBlockUI, 1000);
}

profileForm.addEventListener('submit', async function(event) {
  event.preventDefault();
  if (!currentUser) return;

  await setDoc(doc(db, "users", currentUser.uid), {
    fullName: document.getElementById('profile-name').value,
    email: currentUser.email,
    role: currentUserRole,
    phone: document.getElementById('profile-phone').value,
    designation: document.getElementById('profile-designation').value,
    dob: document.getElementById('profile-dob').value,
    department: document.getElementById('profile-department').value,
    city: document.getElementById('profile-city').value
  }, { merge: true });

  profileSaveMsg.style.display = 'inline';
  setTimeout(() => { profileSaveMsg.style.display = 'none'; }, 3000);
});

// ==========================================
// 7. PERMISSION REQUESTS, AUDIT LOG & SECURITY ALERTS
// ==========================================
openRequestModalBtn.addEventListener('click', () => {
  if (accountBlockedUntil && Date.now() < accountBlockedUntil) {
    showToast("🚫 Your account is currently flagged and blocked from requesting edit access.", "error");
    return;
  }
  requestModal.style.display = 'flex';
});

closeRequestModalBtn.addEventListener('click', () => {
  requestModal.style.display = 'none';
});

requestForm.addEventListener('submit', async function(event) {
  event.preventDefault();
  if (!currentUser || !currentUserData) return;

  const targetField = document.getElementById('request-field').value;
  const durationEl = document.getElementById('request-duration');
  const durationMinutes = Number(durationEl.value);
  const durationLabel = durationEl.options[durationEl.selectedIndex].text;
  const reason = document.getElementById('request-reason').value;

  await addDoc(collection(db, "permission_logs"), {
    uid: currentUser.uid,
    employeeName: currentUserData.fullName,
    employeeEmail: currentUserData.email,
    targetField,
    reason,
    durationMinutes,
    durationLabel,
    status: "Pending",
    requestedAt: new Date().toISOString(),
    reviewedBy: "-",
    notified: false
  });

  requestForm.reset();
  requestModal.style.display = 'none';
  showToast(`📩 Edit request sent for "${targetField}" (${durationLabel})!`, "info");
});

function listenToEmployeeNotifications(uid) {
  if (unsubscribePermissions) unsubscribePermissions();
  const q = query(collection(db, "permission_logs"), where("uid", "==", uid));

  unsubscribePermissions = onSnapshot(q, (snapshot) => {
    snapshot.forEach(async (docSnap) => {
      const log = docSnap.data();
      if (log.notified === false && (log.status === "Approved" || log.status === "Rejected")) {
        if (log.status === "Approved") {
          showToast(`🎉 Admin approved your edit access for "${log.targetField}"!`, "success");
        } else {
          showToast("❌ Your edit permission request was rejected by Admin.", "error");
        }
        await updateDoc(doc(db, "permission_logs", docSnap.id), { notified: true });
      }
    });
  });
}

function listenToSecurityAlerts() {
  if (unsubscribeSecurityAlerts) unsubscribeSecurityAlerts();

  unsubscribeSecurityAlerts = onSnapshot(collection(db, "security_alerts"), (snapshot) => {
    securityAlerts = [];
    snapshot.forEach(async (docSnap) => {
      const alertData = docSnap.data();
      securityAlerts.push({ id: docSnap.id, ...alertData });

      if (alertData.notifiedAdmin === false) {
        showToast(
          `🚨 MALICIOUS ACTIVITY: ${alertData.employeeName} tried editing [${alertData.modifiedFields}] on "${alertData.clientCompany}". Access auto-revoked & account flagged!`,
          "error",
          9000
        );
        await updateDoc(doc(db, "security_alerts", docSnap.id), { notifiedAdmin: true });
      }
    });

    securityAlerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    totalAlertsCountEl.innerText = securityAlerts.length;
    if (securityAlerts.length > 0) {
      alertCountBadge.innerText = securityAlerts.length;
      alertCountBadge.style.display = "inline-block";
    } else {
      alertCountBadge.style.display = "none";
    }

    securityTableBody.innerHTML = '';
    securityAlerts.forEach(alert => {
      const dateStr = new Date(alert.timestamp).toLocaleString('en-IN');
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${dateStr}</td>
        <td><strong>${alert.employeeName}</strong><br><small style="color:var(--text-muted)">${alert.employeeEmail}</small></td>
        <td>${alert.clientCompany}</td>
        <td><span class="status-badge status-active">${(alert.allowedField || '-').toUpperCase()}</span></td>
        <td><span class="status-badge" style="background: rgba(239,68,68,0.15); color: #ef4444;">${(alert.modifiedFields || '-').toUpperCase()}</span></td>
        <td><strong>${alert.actionTaken || 'Access Auto-Revoked'}</strong></td>
      `;
      securityTableBody.appendChild(row);
    });
  });
}

downloadAlertsBtn.addEventListener('click', () => {
  if (securityAlerts.length === 0) {
    showToast("No security alerts to export.", "error");
    return;
  }

  let csv = "Timestamp,Employee Name,Email,Client,Approved Field,Attempted Fields,Action Taken\n";
  securityAlerts.forEach(a => {
    const dateStr = new Date(a.timestamp).toLocaleString('en-IN').replace(/,/g, '');
    csv += `"${dateStr}","${a.employeeName}","${a.employeeEmail}","${a.clientCompany}","${a.allowedField}","${a.modifiedFields}","${a.actionTaken || 'Access Auto-Revoked'}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Security_Alerts_Log_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  showToast("📥 Security alerts log downloaded!", "success");
});

function listenToAllPermissions() {
  if (unsubscribePermissions) unsubscribePermissions();

  unsubscribePermissions = onSnapshot(collection(db, "permission_logs"), (snapshot) => {
    permissionLogs = [];
    let pendingCount = 0;

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.status === "Pending") pendingCount++;
      permissionLogs.push({ id: docSnap.id, ...data });
    });

    permissionLogs.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

    totalRequestsCountEl.innerText = permissionLogs.length;
    pendingRequestsCountEl.innerText = pendingCount;
    if (pendingCount > 0) {
      reqCountBadge.innerText = pendingCount;
      reqCountBadge.style.display = "inline-block";
    } else {
      reqCountBadge.style.display = "none";
    }

    permissionsTableBody.innerHTML = '';
    permissionLogs.forEach(log => {
      const dateStr = new Date(log.requestedAt).toLocaleString('en-IN');
      const targetField = log.targetField || 'status';
      const reason = log.reason || '-';
      const duration = log.durationLabel || '15 Mins';
      const durationMins = log.durationMinutes || 15;
      const badgeClass = log.status === 'Approved' ? 'status-active' : (log.status === 'Pending' ? 'status-pending' : 'status-closed');

      let actionButtons = '-';
      if (log.status === 'Pending') {
        actionButtons = `
          <button class="btn-success" style="padding: 5px 10px; font-size: 0.8rem;" onclick="handlePermission('${log.id}', '${log.uid}', 'Approved', ${durationMins}, '${targetField}')">Approve</button>
          <button class="btn-danger" style="padding: 5px 10px; font-size: 0.8rem;" onclick="handlePermission('${log.id}', '${log.uid}', 'Rejected', ${durationMins}, '${targetField}')">Reject</button>
        `;
      } else if (log.status === 'Approved') {
        actionButtons = `<button class="btn-danger" style="padding: 5px 10px; font-size: 0.8rem;" onclick="revokePermission('${log.id}', '${log.uid}')">Revoke</button>`;
      }

      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${log.employeeName}</strong><br><small style="color:var(--text-muted)">${log.employeeEmail}</small></td>
        <td>${dateStr}</td>
        <td><span class="status-badge status-pending">${targetField.toUpperCase()}</span></td>
        <td>${reason}</td>
        <td>${duration}</td>
        <td><span class="status-badge ${badgeClass}">${log.status}</span></td>
        <td>${log.reviewedBy}</td>
        <td>${actionButtons}</td>
      `;
      permissionsTableBody.appendChild(row);
    });
  });
}

downloadLogsBtn.addEventListener('click', () => {
  if (permissionLogs.length === 0) {
    showToast("No permission logs to export.", "error");
    return;
  }

  let csv = "Employee Name,Email,Requested At,Target Field,Reason,Duration,Status,Reviewed By\n";
  permissionLogs.forEach(log => {
    const dateStr = new Date(log.requestedAt).toLocaleString('en-IN').replace(/,/g, '');
    csv += `"${log.employeeName}","${log.employeeEmail}","${dateStr}","${log.targetField || 'status'}","${(log.reason || '-').replace(/"/g, '""')}","${log.durationLabel || '15 Mins'}","${log.status}","${log.reviewedBy}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Permission_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  showToast("📥 Permission logs downloaded!", "success");
});

window.handlePermission = async function(logId, employeeUid, decision, durationMinutes, targetField) {
  if (currentUserRole !== "admin") return;

  const expiresAt = decision === "Approved" ? Date.now() + (durationMinutes * 60 * 1000) : null;

  await updateDoc(doc(db, "permission_logs", logId), {
    status: decision,
    reviewedBy: currentUserData.fullName,
    reviewedAt: new Date().toISOString(),
    expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    notified: false
  });

  if (decision === "Approved") {
    await setDoc(doc(db, "users", employeeUid), {
      canEdit: true,
      allowedField: targetField,
      editExpiresAt: expiresAt
    }, { merge: true });
    showToast(`✅ Edit access granted for "${targetField}" (${durationMinutes} min).`, "success");
  } else {
    showToast("Request rejected and logged.", "info");
  }
};

window.revokePermission = async function(logId, employeeUid) {
  if (currentUserRole !== "admin") return;

  await setDoc(doc(db, "users", employeeUid), { canEdit: false, allowedField: null, editExpiresAt: null }, { merge: true });
  await updateDoc(doc(db, "permission_logs", logId), {
    status: "Revoked",
    reviewedBy: currentUserData.fullName
  });
  showToast("🔒 Edit access revoked.", "info");
};

// ==========================================
// 8. CLIENTS REAL-TIME SYNC, TABLE, CHART & CSV
// ==========================================
function listenToClients() {
  if (unsubscribeClients) unsubscribeClients();
  unsubscribeClients = onSnapshot(collection(db, "clients"), (snapshot) => {
    clients = [];
    snapshot.forEach((docSnap) => {
      clients.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderTable();
  });
}

function renderTable() {
  tableBody.innerHTML = '';
  let total = 0;

  const searchTerm = searchInput.value.toLowerCase();
  const filteredClients = clients.filter(client => {
    return client.company.toLowerCase().includes(searchTerm) ||
           client.contact.toLowerCase().includes(searchTerm);
  });

  filteredClients.forEach(client => {
    total += Number(client.value);
    const row = document.createElement('tr');

    let actionCell = '';
    if (currentUserRole === "admin") {
      actionCell = `<td>
        <button class="btn-edit" onclick="openEditModal('${client.id}')">Edit</button>
        <button class="btn-danger" onclick="deleteClient('${client.id}')">Delete</button>
      </td>`;
    } else if (canEditClients) {
      actionCell = `<td>
        <button class="btn-edit" onclick="openEditModal('${client.id}')">Edit</button>
      </td>`;
    }

    row.innerHTML = `
      <td>${client.company}</td>
      <td>${client.contact}</td>
      <td><span class="status-badge status-${client.status.toLowerCase()}">${client.status}</span></td>
      <td>₹${Number(client.value).toLocaleString('en-IN')}</td>
      ${actionCell}
    `;
    tableBody.appendChild(row);
  });

  if (totalRevenueEl) {
    totalRevenueEl.innerText = `₹${total.toLocaleString('en-IN')}`;
  }

  updateChart(filteredClients);
}

searchInput.addEventListener('input', renderTable);

downloadCsvBtn.addEventListener('click', () => {
  if (clients.length === 0) {
    showToast("No client data to export.", "error");
    return;
  }

  let csvContent = "Company,Contact Person,Status,Deal Value (INR)\n";
  clients.forEach(c => {
    csvContent += `"${c.company}","${c.contact}","${c.status}",${c.value}\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `CRM_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  showToast("📥 Report downloaded!", "success");
});

function updateChart(data) {
  const ctx = document.getElementById('pipeline-chart').getContext('2d');
  let activeCount = 0, pendingCount = 0, closedCount = 0;

  data.forEach(client => {
    if (client.status === 'Active') activeCount++;
    else if (client.status === 'Pending') pendingCount++;
    else if (client.status === 'Closed') closedCount++;
  });

  const totalCount = activeCount + pendingCount + closedCount;
  const getPct = (val) => totalCount === 0 ? 0 : Math.round((val / totalCount) * 100);

  if (pipelineChart) pipelineChart.destroy();

  pipelineChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [
        `Active (${getPct(activeCount)}%)`,
        `Pending (${getPct(pendingCount)}%)`,
        `Closed (${getPct(closedCount)}%)`
      ],
      datasets: [{
        data: [activeCount, pendingCount, closedCount],
        backgroundColor: ['#10b981', '#f59e0b', '#94a3b8'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: (context) => ` ${context.raw} clients (${getPct(context.raw)}%)`
          }
        }
      }
    }
  });
}

// ==========================================
// 9. FIREBASE CRUD & MALICIOUS ACTIVITY CHECK
// ==========================================
addForm.addEventListener('submit', async function(event) {
  event.preventDefault();

  await addDoc(collection(db, "clients"), {
    company: document.getElementById('add-company').value,
    contact: document.getElementById('add-contact').value,
    status: document.getElementById('add-status').value,
    value: Number(document.getElementById('add-value').value)
  });

  addForm.reset();
  showToast("✅ Client added!", "success");
});

window.openEditModal = function(clientId) {
  if (!canEditClients) return;
  const client = clients.find(c => c.id === clientId);
  if (!client) return;

  document.getElementById('edit-id').value = client.id;
  document.getElementById('edit-company').value = client.company;
  document.getElementById('edit-contact').value = client.contact;
  document.getElementById('edit-status').value = client.status;
  document.getElementById('edit-value').value = client.value;

  editModal.style.display = 'flex';
};

closeModalBtn.addEventListener('click', () => {
  editModal.style.display = 'none';
});

editForm.addEventListener('submit', async function(event) {
  event.preventDefault();
  if (!canEditClients) return;

  const id = document.getElementById('edit-id').value;
  const oldClient = clients.find(c => c.id === id);

  const updatedData = {
    company: document.getElementById('edit-company').value,
    contact: document.getElementById('edit-contact').value,
    status: document.getElementById('edit-status').value,
    value: Number(document.getElementById('edit-value').value)
  };

  // MALICIOUS ACTIVITY CHECK, AUTO-REVOKE & ACCOUNT FLAG/BLOCK
  if (currentUserRole !== "admin" && oldClient) {
    const changedFields = [];
    if (oldClient.company !== updatedData.company) changedFields.push("company");
    if (oldClient.contact !== updatedData.contact) changedFields.push("contact");
    if (oldClient.status !== updatedData.status) changedFields.push("status");
    if (Number(oldClient.value) !== updatedData.value) changedFields.push("value");

    const unauthorizedFields = changedFields.filter(field => field !== allowedEditField);

    if (unauthorizedFields.length > 0) {
      const blockedUntil = Date.now() + (BLOCK_DURATION_MINUTES * 60 * 1000);

      await addDoc(collection(db, "security_alerts"), {
        employeeUid: currentUser.uid,
        employeeName: currentUserData.fullName,
        employeeEmail: currentUserData.email,
        clientCompany: oldClient.company,
        allowedField: allowedEditField,
        modifiedFields: unauthorizedFields.join(", "),
        actionTaken: `Edit Blocked, Access Revoked & Flagged (${BLOCK_DURATION_MINUTES}m)`,
        timestamp: new Date().toISOString(),
        notifiedAdmin: false
      });

      await setDoc(doc(db, "users", currentUser.uid), {
        canEdit: false,
        allowedField: null,
        editExpiresAt: null,
        isFlagged: true,
        blockedUntil
      }, { merge: true });

      editModal.style.display = 'none';
      showToast(`🚫 Unauthorized edit blocked! Your account has been flagged and blocked for ${BLOCK_DURATION_MINUTES} mins.`, "error", 7000);
      return;
    }
  }

  await updateDoc(doc(db, "clients", id), updatedData);
  editModal.style.display = 'none';
  showToast("✏️ Client updated successfully!", "success");
});

window.deleteClient = async function(idToDelete) {
  if (currentUserRole !== "admin") return;
  await deleteDoc(doc(db, "clients", idToDelete));
  showToast("🗑️ Client deleted.", "info");
};
