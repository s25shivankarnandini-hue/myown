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
    alert("Login is successful!");
}

// GENERATE TOKEN FUNCTION
function generateToken() {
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
    const tokenNumber =
        "T" + Math.floor(1000 + Math.random() * 9000);
    alert(
        "Token generated successfully!\n\n" +
        "Student Name: " + name +
        "\nDepartment: " + department +
        "\nToken Number: " + tokenNumber
    );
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