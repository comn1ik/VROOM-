const currentUser = localStorage.getItem("currentUser");

if (!currentUser) {
    alert("Please log in first.");
    window.location.href = "Login.html";
} else {
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.email === currentUser);

    if (!user) {
        localStorage.removeItem("currentUser");
        alert("Account not found.");
        window.location.href = "Login.html";

    } else if (user.status !== "Active") {
        localStorage.removeItem("currentUser");
        alert("Your account is suspended.");
        window.location.href = "Login.html";

    } else if (user.role !== "Admin") {
        alert("Access denied. Admins only.");
             window.location.href = "HOME.html";

    } else {
        const logoutbtn = document.getElementById("logoutbtn");

        logoutbtn.addEventListener("click", function() {
            localStorage.removeItem("currentUser");
            alert("Logged out successfully.");
            window.location.href = "Login.html";
        });
    }
}