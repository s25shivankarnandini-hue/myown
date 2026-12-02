//  LOGIN FUNCTION
function loginUser() {
    const email = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const emailPattern =
        /^s[0-9]{2}_[a-zA-Z]+_[a-zA-Z]+@mgmcen\.ac\.in$/;
    if (email === "" || password === "") {
        alert("Please enter email and password.");
        return;
    }
    if (!emailPattern.test(email)) {
        alert("Please enter a valid college email.");
        return;
    }
    const passwordPattern =
    /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[@#$%^&*!]).{10,}$/;

    if (!passwordPattern.test(password)) {
    alert("Password must contain letters, numbers and special characters. Minimum 8 characters.");
    return;
    }
    alert("Login is successful!");
    console.log("Redirecting to Status page");
    window.location.href = "token.html";
}
 async function generateToken() {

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
            throw new Error("Token generation failed");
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

//  CHECK TOKEN STATUS FUNCTION
function checkStatus() {
    const tokenInput = document.getElementById("tokenNumber");
    if (!tokenInput) {
        alert("Token number field not found.");
        return;
    }
    const token = tokenInput.value.trim();
    if (token === "") {
        alert("Please enter your token number.");
        return;
    }
    alert(
        "Token Number: " + token +
        "\nStatus: Waiting"
    );
}

// CONTACT FORM VALIDATION
function sendMessage() {
    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("message").value.trim();
    // Full Name Validation
    const namePattern = /^[A-Za-z]+(?:\s+[A-Za-z]+)+$/;
    // College Email Validation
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
    alert("Message sent successfully!");
}
async function checkTokenStatus() {

    const token = document.getElementById("searchToken").value.trim();

    if (token === "") {
        alert("Please enter your token number.");
        return;
    }

    try {
        const response = await fetch(
            'http://localhost:3000/check-status?token=' + encodeURIComponent(token)
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.message);
            return;
        }

        document.getElementById("tokenStatus").innerText =
            "Status: " + result.status;

        document.getElementById("currentToken").innerText =
            result.currentToken;

        document.getElementById("yourToken").innerText =
            result.token;

        document.getElementById("peopleAhead").innerText =
            result.peopleAhead;

        document.getElementById("waitingTime").innerText =
             (result.peopleAhead * 5) + "Minutes";
    } catch (error) {
        alert("Unable to check token status.");
        console.log(error);
    }
}
// COMPLETE CURRENT TOKEN
async function completeCurrentToken() {

    try {
        const response = await fetch('/complete-token', {
            method: 'POST'
        });

        const result = await response.json();

        document.getElementById("adminCurrentToken").innerText =
            result.currentToken;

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
                result.message;
            return;
        }

        document.getElementById("adminCurrentToken").innerText =
            result.currentToken;

        document.getElementById("adminMessage").innerText =
            result.message;

    } catch (error) {
        alert("Unable to call next token.");
        console.log(error);
    }
}
// DISPLAY ALL TOKENS
async function loadAllTokens() {

    try {
        const response = await fetch('/all-tokens');
        const tokens = await response.json();

        const table = document.getElementById("allTokensList");
        const waitingDiv = document.getElementById("waitingTokens");
        const completedDiv = document.getElementById("completedTokens");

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
                waitingDiv.innerHTML += `<p>${token.token} - ${token.name}</p>`;
            }

            if (token.status === "Completed") {
                completed++;
                completedDiv.innerHTML += `<p>${token.token} - ${token.name}</p>`;
            }
        });

        document.getElementById("waitingCount").innerText = waiting;
        document.getElementById("completedCount").innerText = completed;

    } catch (error) {
        console.log(error);
    }
}

window.onload = loadAllTokens;
setInterval(localAllTokens, 5000);