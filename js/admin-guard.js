// admin-guard.js - only an active Admin may open the admin pages
(function () {
    var email = localStorage.getItem("currentUser");
    var users = [];
    try { users = JSON.parse(localStorage.getItem("users")) || []; } catch (e) { users = []; }
    var user = users.find(function (u) { return u.email === email; });
    if (!user || user.status !== "Active") {
        localStorage.removeItem("currentUser");
        window.location.replace("Login.html");
        throw new Error("Please log in first.");
    }
    if (user.role !== "Admin") {
        window.location.replace("HOME.html");
        throw new Error("Access denied. Admins only.");
    }
})();
