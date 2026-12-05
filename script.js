// LOGIN FUNCTION
async function loginUser() {
    const email = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const emailPattern =
        /^s[0-9]{2}_[a-zA-Z]+_[a-zA-Z]+@mgmcen\.ac\.in$/;
    const passwordPattern =
        /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[@#$%^&*!]).{10,}$/;
    if (email === "" || password === "") {
        alert("Please enter email and password.");
        return;
    }
    if (!emailPattern.test(email)) {
        alert("Please enter a valid college email.");
        return;
    }
    if (!passwordPattern.test(password)) {
        alert("Password must contain letters, numbers and special characters. Minimum 10 characters.");
        return;
    }
    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        const data = await response.json();
        if (!response.ok) {
            alert(data.message || "Login failed.");
            return;
        }
        if (data.message === 'Login successful!') {
            sessionStorage.setItem("isLoggedIn", "true");
            alert(data.message);
            window.location.href = "token.html";
        } else {
            alert(data.message || "Invalid login details.");
        }
    } catch (error) {
        alert("Login failed. Please try again.");
        console.log(error);
    }
}
// GENERATE TOKEN FUNCTION
async function generateToken() {
    if (sessionStorage.getItem("isLoggedIn") !== "true") {
        alert("Please login first.");
        window.location.href = "login.html";
        return;
    }
    const name = document.getElementById("studentName").value.trim();
    const department = document.getElementById("department").value;
    const namePattern = /^[A-Za-z]+(?:\s+[A-Za-z]+)+$/;
    if (name === "" || department === "") {
        alert("Please fill all required fields.");
        return;
    }
    if (!namePattern.test(name)) {
        alert("Please enter your valid full name using letters only.");
        return;
    }
    try {
        const response = await fetch('/generate-token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                department: department
            })
        });
        const result = await response.json();
        if (!response.ok) {
            alert(result.message || "Token generation failed.");
            return;
        }
        alert(
            "Token generated successfully!\n\n" +
            "Student Name: " + result.name +
            "\nDepartment: " + result.department +
            "\nToken Number: " + result.token
        );
    } catch (error) {
        alert("Unable to generate token. Please try again.");
        console.log(error);
    }
}
// CHECK TOKEN STATUS FUNCTION
async function checkTokenStatus() {
    const token = document.getElementById("searchToken").value.trim();
    if (token === "") {
        alert("Please enter your token number.");
        return;
    }
    try {
        const response = await fetch(
            '/check-status?token=' + encodeURIComponent(token)
        );
        const result = await response.json();
        if (!response.ok) {
            alert(result.message || "Token not found.");
            return;
        }
        document.getElementById("tokenStatus").innerText =
            "Status: " + result.status;
        document.getElementById("currentToken").innerText =
            result.currentToken || "No active token";
        document.getElementById("yourToken").innerText =
            result.token;
        document.getElementById("peopleAhead").innerText =
            result.peopleAhead;
        document.getElementById("waitingTime").innerText =
            (result.peopleAhead * 5) + " Minutes";
    } catch (error) {
        alert("Unable to check token status.");
        console.log(error);
    }
}
// CONTACT FORM VALIDATION
function sendMessage() {
    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("message").value.trim();
    const namePattern = /^[A-Za-z]+(?:\s+[A-Za-z]+)+$/;
    const emailPattern =
        /^s[0-9]{2}_[a-zA-Z]+_[a-zA-Z]+@mgmcen\.ac\.in$/;
    if (name === "" || email === "" || message === "") {
        alert("Please fill all fields.");
        return;
    }
    if (!namePattern.test(name)) {
        alert("Please enter your valid full name using letters only.");
        return;
    }
    if (!emailPattern.test(email)) {
        alert("Please enter your valid college email address.");
        return;
    }
    alert("Contact form validated successfully. Message sending is not connected to the backend yet.");
}
// COMPLETE CURRENT TOKEN
async function completeCurrentToken() {
    try {
        const response = await fetch('/complete-token', {
            method: 'POST'
        });
        const result = await response.json();
        if (!response.ok) {
            document.getElementById("adminMessage").innerText =
                result.message || "Unable to complete token.";
            return;
        }
        document.getElementById("adminCurrentToken").innerText =
            result.currentToken || "No active token";
        document.getElementById("adminMessage").innerText =
            result.message;
        await loadAllTokens();
    } catch (error) {
        alert("Unable to complete token.");
        console.log(error);
    }
}
// CALL NEXT TOKEN
async function callNextToken() {
    try {
        const response = await fetch('/call-next-token', {
            method: 'POST'
        });
        const result = await response.json();
        if (!response.ok) {
            document.getElementById("adminMessage").innerText =
                result.message || "Unable to call next token.";
            return;
        }
        document.getElementById("adminCurrentToken").innerText =
            result.currentToken || "No active token";
        document.getElementById("adminMessage").innerText =
            result.message;
        await loadAllTokens();
    } catch (error) {
        alert("Unable to call next token.");
        console.log(error);
    }
}
// DISPLAY ALL TOKENS
async function loadAllTokens() {
    const table = document.getElementById("allTokensList");
    // Run only on Admin page
    if (!table) {
        return;
    }
    try {
        const response = await fetch('/all-tokens');
        if (!response.ok) {
            throw new Error("Unable to load tokens.");
        }
        const tokens = await response.json();
        const waitingDiv = document.getElementById("waitingTokens");
        const completedDiv = document.getElementById("completedTokens");
        if (!waitingDiv || !completedDiv) {
            return;
        }
        table.innerHTML = "";
        waitingDiv.innerHTML = "";
        completedDiv.innerHTML = "";
        let waiting = 0;
        let completed = 0;
        tokens.forEach(token => {
            table.innerHTML += `
                <tr>
                    <td>${token.token}</td>
                    <td>${token.name}</td>
                    <td>${token.department}</td>
                    <td>${token.status}</td>
                </tr>
            `;
            if (token.status === "Waiting") {
                waiting++;
                waitingDiv.innerHTML +=
                    `<p>${token.token} - ${token.name}</p>`;
            }
            if (token.status === "Completed") {
                completed++;
                completedDiv.innerHTML +=
                    `<p>${token.token} - ${token.name}</p>`;
            }
        });
        const waitingCount = document.getElementById("waitingCount");
        const completedCount = document.getElementById("completedCount");
        if (waitingCount) {
            waitingCount.innerText = waiting;
        }
        if (completedCount) {
            completedCount.innerText = completed;
        }
    } catch (error) {
        console.log("Token loading error:", error);
    }
}
// ADMIN PAGE LOAD AND AUTO REFRESH
window.addEventListener("load", () => {
    if (document.getElementById("allTokensList")) {
        loadAllTokens();
    }
});
setInterval(() => {
    if (document.getElementById("allTokensList")) {
        loadAllTokens();
    }
}, 5000);