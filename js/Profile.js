let currentUser = localStorage.getItem("currentUser");

if (!currentUser) {
    alert("You are not logged in. Please log in to access your profile.");
    window.location.href = "Login.html";
} else {
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.email === currentUser);

    if (!user) {
        alert("Account not found.");
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    } else if (user.status !== "Active") {
        alert("Your account is suspended. Please contact support.");
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    } else if (user.role !== "Driver") {
        alert("Access denied.");
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    } else {
        const nameInput = document.getElementById("name");
        const emailInput = document.getElementById("email");
        const phoneInput = document.getElementById("phoneNumber");
        const profileName = document.getElementById("profileName");
        const editbtn = document.getElementById("editbtn");
        const savebtn = document.getElementById("savebtn");
        const profileForm = document.getElementById("profileForm");
        const logoutbtn = document.getElementById("logoutbtn");
        const profileError = document.getElementById("profileError");
        const profileErrorText = document.getElementById("profileErrorText");
        const profileSuccess = document.getElementById("profileSuccess");

        let isEditing = false;

        function showError(message) {
            profileErrorText.textContent = message;
            profileError.hidden = false;
            profileSuccess.hidden = true;
        }

        function clearMessages() {
            profileError.hidden = true;
            profileErrorText.textContent = "";
            profileSuccess.hidden = true;
        }

        function setEditing(editing) {
            isEditing = editing;
            nameInput.readOnly = !editing;
            emailInput.readOnly = !editing;
            phoneInput.readOnly = !editing;
            editbtn.disabled = editing;
            savebtn.disabled = !editing;
        }

        nameInput.value = user.name;
        emailInput.value = user.email;
        phoneInput.value = user.phoneNumber;
        profileName.textContent = user.name;

        setEditing(false);

        editbtn.addEventListener("click", function() {
            clearMessages();
            setEditing(true);
            nameInput.focus();
        });

        profileForm.addEventListener("submit", function(event) {
            event.preventDefault();
            clearMessages();

            if (!isEditing) {
                showError("Please click Edit Profile first.");
                return;
            }

            const name = nameInput.value.trim();
            const email = emailInput.value.trim().toLowerCase();
            const phoneNumber = phoneInput.value.trim();

            if (!name || !email || !phoneNumber) {
                showError("Please fill in all fields.");
                return;
            }

            if (emailInput.validity.typeMismatch) {
                showError("Please enter a valid email address.");
                return;
            }

            if (!/^(?=.{3,50}$)[A-Za-z\u0600-\u06FF]+(?:[\s'-][A-Za-z\u0600-\u06FF]+)*$/.test(name)) {
                showError("Name must contain letters only (at least 3).");
                return;
            }

            if (!/^05\d{8}$/.test(phoneNumber)) {
                showError("Phone number must start with 05 and contain 10 digits.");
                return;
            }

            const emailExists = users.some(u =>
                u.email === email && u.email !== currentUser
            );

            if (emailExists) {
                showError("Email already exists. Please use a different email.");
                return;
            }

            user.name = name;
            user.email = email;
            user.phoneNumber = phoneNumber;

            localStorage.setItem("users", JSON.stringify(users));
            localStorage.setItem("currentUser", email);

            // Keep the driver's reservations and history linked to the new email
            if (email !== currentUser) {
                ["reservations", "chargingHistory"].forEach(function (key) {
                    const list = JSON.parse(localStorage.getItem(key)) || [];

                    list.forEach(function (item) {
                        if (item.userEmail === currentUser) item.userEmail = email;
                    });

                    localStorage.setItem(key, JSON.stringify(list));
                });
            }

            currentUser = email;

            nameInput.value = name;
            emailInput.value = email;
            phoneInput.value = phoneNumber;
            profileName.textContent = name;

            setEditing(false);
            profileSuccess.hidden = false;
        });

        logoutbtn.addEventListener("click", function() {
            localStorage.removeItem("currentUser");
            window.location.href = "Login.html";
        });
    }
}