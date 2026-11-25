/* Smart Queue: shared script for all pages */

const SQ = { minutesPerPerson: 2, prefix: "A-" };

const $ = (id) => document.getElementById(id);
const fmt = (n) => SQ.prefix + String(n).padStart(2, "0");

function getNum(key, fallback) {
    const v = parseInt(localStorage.getItem(key), 10);
    return Number.isNaN(v) ? fallback : v;
}

/* ---------- Messages (Bootstrap toast) ---------- */
function showToast(message, type) {
    const el = $("appToast");
    if (!el || !window.bootstrap) {
        alert(message);
        return;
    }
    el.className = "toast align-items-center border-0 text-bg-" + (type || "dark");
    $("toastMsg").textContent = message;
    bootstrap.Toast.getOrCreateInstance(el, { delay: 3500 }).show();
}

/* ---------- Form validation helpers ---------- */
function markInvalid(el, message) {
    el.classList.add("is-invalid");
    el.setAttribute("aria-invalid", "true");
    const box = el.closest(".mb-3, .mb-4") || el.parentElement;
    const fb = box.querySelector(".invalid-feedback");
    if (fb) {
        fb.textContent = message;
        fb.style.display = "block";
    }
}

function clearInvalid(el) {
    el.classList.remove("is-invalid");
    el.removeAttribute("aria-invalid");
    const box = el.closest(".mb-3, .mb-4") || el.parentElement;
    const fb = box.querySelector(".invalid-feedback");
    if (fb) fb.style.display = "";
}

/* rules: [{ id, ok, msg }]. Returns true when every rule passes. */
function validate(rules) {
    let firstBad = null;
    rules.forEach((r) => {
        const el = $(r.id);
        if (!r.ok) {
            markInvalid(el, r.msg);
            if (!firstBad) firstBad = el;
        } else {
            clearInvalid(el);
        }
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
}

["input", "change"].forEach((evt) =>
    document.addEventListener(evt, (e) => {
        if (e.target.classList && e.target.classList.contains("is-invalid")) {
            clearInvalid(e.target);
        }
    })
);

/* ---------- Navigation: sign in / sign out ---------- */
function setupNav() {
    const link = $("authLink");
    if (!link) return;
    if (localStorage.getItem("sqUser")) {
        link.querySelector("span").textContent = "Sign out";
        link.setAttribute("href", "home.html");
        link.addEventListener("click", () => {
            localStorage.removeItem("sqUser");
        });
    }
}

/* ---------- Login ---------- */
function loginUser() {
    const email = $("username").value.trim();
    const password = $("password").value;

    // College email format: syear_surname_name@mgmcen.ac.in
    const emailPattern = /^[a-zA-Z0-9]+_[a-zA-Z]+_[a-zA-Z]+@mgmcen\.ac\.in$/;

    const ok = validate([
        {
            id: "username",
            ok: email !== "" && emailPattern.test(email),
            msg: email === ""
                ? "Enter your college email."
                : "Use the format syear_surname_name@mgmcen.ac.in."
        },
        {
            id: "password",
            ok: password.length >= 4,
            msg: password === ""
                ? "Enter your password."
                : "Password must be at least 4 characters."
        }
    ]);
    if (!ok) return;

    localStorage.setItem("sqUser", email);
    showToast("Signed in. Taking you to the token page.", "success");
    setTimeout(() => { window.location.href = "token.html"; }, 1000);
}

function togglePassword() {
    const input = $("password");
    const icon = $("togglePwIcon");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    icon.className = show ? "bi bi-eye-slash" : "bi bi-eye";
    $("togglePw").setAttribute("aria-label", show ? "Hide password" : "Show password");
}

/* ---------- Contact ---------- */
function sendMessage() {
    const name = $("contactName").value.trim();
    const email = $("contactEmail").value.trim();
    const message = $("message").value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const ok = validate([
        { id: "contactName", ok: name !== "", msg: "Enter your name." },
        {
            id: "contactEmail",
            ok: email !== "" && emailPattern.test(email),
            msg: email === "" ? "Enter your email." : "Enter a valid email, like name@example.com."
        },
        { id: "message", ok: message !== "", msg: "Write a short message." }
    ]);
    if (!ok) return;

    showToast("Message sent. Thank you for getting in touch.", "success");
    $("contactForm").reset();
    $("msgCount").textContent = "0";
}

/* ---------- Queue state ---------- */
function queueState() {
    const count = getNum("tokenCount", 0);
    const current = getNum("currentToken", 1);
    const token = localStorage.getItem("yourToken");
    const num = token ? parseInt(token.split("-")[1], 10) : null;
    const start = getNum("startToken", current);
    return { count, current, token, num, start };
}

function describeToken(s) {
    if (!s.token) return { state: "none", ahead: 0, wait: 0 };
    if (s.num < s.current) return { state: "done", ahead: 0, wait: 0 };
    if (s.num === s.current) return { state: "turn", ahead: 0, wait: 0 };
    const ahead = s.num - s.current;
    return { state: "waiting", ahead, wait: ahead * SQ.minutesPerPerson };
}

const waitText = (min) => min + " min";
const servingText = (s) => (s.current <= s.count ? fmt(s.current) : "None");

/* ---------- Token page ---------- */
function prefillTokenForm() {
    const select = $("department");
    if (!select) return;
    const dept = new URLSearchParams(window.location.search).get("dept");
    if (dept && Array.from(select.options).some((o) => o.value === dept)) {
        select.value = dept;
    }
    const name = $("studentName");
    if (name && !name.value) name.value = localStorage.getItem("studentName") || "";
}

function generateToken() {
    const name = $("studentName").value.trim();
    const department = $("department").value;

    const ok = validate([
        { id: "studentName", ok: name !== "", msg: "Enter your name." },
        { id: "department", ok: department !== "", msg: "Choose a department." }
    ]);
    if (!ok) return;

    const s = queueState();
    const info = describeToken(s);
    if (info.state === "waiting" || info.state === "turn") {
        showToast("You already have token " + s.token + ".", "dark");
        renderTokenPage();
        return;
    }

    const count = s.count + 1;
    const token = fmt(count);

    localStorage.setItem("tokenCount", count);
    localStorage.setItem("yourToken", token);
    localStorage.setItem("studentName", name);
    localStorage.setItem("department", department);
    localStorage.setItem("startToken", s.current);

    renderTokenPage();
    showToast("Your token is " + token + ".", "success");
}

function renderTokenPage() {
    if (!$("tokenForm")) return;
    const s = queueState();
    const info = describeToken(s);
    const active = info.state === "waiting" || info.state === "turn";

    $("formCard").classList.toggle("d-none", active);
    $("ticketCard").classList.toggle("d-none", !active);
    if (!active) return;

    $("ticketNumber").textContent = s.token;
    $("ticketName").textContent = localStorage.getItem("studentName") || "";
    $("ticketDept").textContent = localStorage.getItem("department") || "";
    $("ticketAhead").textContent = info.ahead;
    $("ticketWait").textContent = waitText(info.wait);
}

function cancelToken() {
    ["yourToken", "studentName", "department", "startToken"].forEach((k) =>
        localStorage.removeItem(k)
    );
    showToast("Your token was cancelled.", "dark");
    refreshAll();
}

/* ---------- Status page ---------- */
function updateStatus() {
    if (!$("currentToken")) return;

    const s = queueState();
    const info = describeToken(s);
    const dept = localStorage.getItem("department") || "";

    $("currentToken").textContent = servingText(s);
    $("YourToken").textContent = s.token || "None";
    $("PeopleAhead").textContent = info.state === "none" ? "0" : info.ahead;
    $("waitTime").textContent = waitText(info.wait);
    $("yourName").textContent = localStorage.getItem("studentName") || "Not set";
    $("yourDept").textContent = dept || "Not set";

    const badges = {
        none: ["No token", "text-bg-secondary"],
        waiting: ["Waiting", "text-bg-warning"],
        turn: ["Your turn", "text-bg-success"],
        done: ["Completed", "text-bg-secondary"]
    };
    const badge = $("statusBadge");
    badge.textContent = badges[info.state][0];
    badge.className = "badge rounded-pill fs-6 " + badges[info.state][1];

    const messages = {
        none: "You haven't taken a token yet. Get one to see your place in line.",
        waiting: info.ahead + (info.ahead === 1 ? " person is" : " people are") +
            " ahead of you. Estimated wait: about " + info.wait + " min.",
        turn: "It's your turn. Please go to the " + dept + " counter now.",
        done: "Your token has been called. Take a new token if you need more help."
    };
    $("statusMsg").textContent = messages[info.state];

    // Progress toward your turn
    let pct = 0;
    if (info.state === "waiting") {
        pct = Math.round(((s.current - s.start) / (s.num - s.start)) * 100);
        pct = Math.max(0, Math.min(100, pct));
    } else if (info.state === "turn" || info.state === "done") {
        pct = 100;
    }
    $("progressWrap").classList.toggle("d-none", info.state === "none" || info.state === "done");
    const bar = $("progressBar");
    bar.style.width = pct + "%";
    bar.classList.toggle("is-turn", info.state === "turn");
    bar.parentElement.setAttribute("aria-valuenow", pct);

    // Buttons
    const hasActive = info.state === "waiting" || info.state === "turn";
    $("getTokenBtn").classList.toggle("d-none", hasActive);
    $("cancelBtn").classList.toggle("d-none", !hasActive);
}

/* Staff controls (testing only, stored in this browser) */
function callNext() {
    const s = queueState();
    if (s.current > s.count) {
        showToast("No one is waiting right now.", "dark");
        return;
    }
    localStorage.setItem("currentToken", s.current + 1);
    refreshAll();
    showToast(
        s.current + 1 > s.count ? "The queue is now empty." : "Now serving " + fmt(s.current + 1) + ".",
        "dark"
    );
}

function resetQueue() {
    if (!window.confirm("Reset the whole queue? This clears all tokens in this browser.")) return;
    ["tokenCount", "currentToken", "yourToken", "studentName", "department", "startToken"].forEach((k) =>
        localStorage.removeItem(k)
    );
    refreshAll();
    showToast("Queue reset.", "dark");
}

/* ---------- Home page ---------- */
function updateHero() {
    if (!$("heroNow")) return;
    const s = queueState();
    $("heroNow").textContent = s.current <= s.count ? fmt(s.current) : "\u2014";
    $("heroWaiting").textContent = Math.max(0, s.count - s.current);
}

/* ---------- Start up ---------- */
function refreshAll() {
    updateStatus();
    updateHero();
    renderTokenPage();
}

document.addEventListener("DOMContentLoaded", function () {
    setupNav();
    prefillTokenForm();

    const msg = $("message");
    if (msg && $("msgCount")) {
        msg.addEventListener("input", () => {
            $("msgCount").textContent = msg.value.length;
        });
    }

    refreshAll();
    setInterval(refreshAll, 4000);
    window.addEventListener("storage", refreshAll);
});
