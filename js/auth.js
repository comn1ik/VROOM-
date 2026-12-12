async function hashPassword(password) {
    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}
const registerError =document.getElementById("registerError");
const registerErrorText= document.getElementById("registerErrorText");
const registerSuccess = document.getElementById("registerSuccess");
const registerSuccessText = document.getElementById("registerSuccessText");
const registerForm = document.getElementById("registerForm");
 function showRegisterError(message){
    registerErrorText.textContent=message;
    registerError.hidden=false;
 }
 function showRegisterSuccess(message){
    registerSuccessText.textContent=message;
    registerSuccess.hidden=false;
 }
if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();
       registerError.hidden=true;
       registerErrorText.textContent="";
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const phoneNumber = document.getElementById("phoneNumber").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (!name || !email || !phoneNumber || !password || !confirmPassword) {
            showRegisterError("Please fill in all fields!");
            return;
        }

        if (!/^(?=.{3,50}$)[A-Za-z\u0600-\u06FF]+(?:[\s'-][A-Za-z\u0600-\u06FF]+)*$/.test(name)) {
            showRegisterError("Name must contain letters only (at least 3)!");
            return;
        }

        if (password.length < 8) {
            showRegisterError("Password must be at least 8 characters!");
            return;
        }

        if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            showRegisterError("Password must contain letters and numbers!");
            return;
        }

        if (password !== confirmPassword) {
            showRegisterError("Passwords do not match!");
            return;
        }

        if (!/^05\d{8}$/.test(phoneNumber)) {
            showRegisterError("Phone number must start with 05 and contain 10 digits!");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];

        const emailExists = users.some(u => u.email === email);

        if (emailExists) {
            showRegisterError("Email already exists!");
            return;
        }

        const hashedPassword = await hashPassword(password);

        const user = {
            name: name,
            email: email,
            phoneNumber: phoneNumber,
            role: "Driver",
            status: "Active",
            passwordHash: hashedPassword,
            vehicles: [],
            paymentMethods: []
        };

        users.push(user);
        localStorage.setItem("users", JSON.stringify(users));

        showRegisterSuccess("Account created successfully!");
        registerForm.querySelector('button[type="submit"]').disabled=true;
        setTimeout(function(){
            window.location.href="Login.html";
        }, 2000);
    });
}
const loginError = document.getElementById("loginError");
const errorText = document.getElementById("errorText");

function showLoginError(message) {
    errorText.textContent = message;
    loginError.hidden = false;
}
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();
       loginError.hidden = true;
       errorText.textContent = "";
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        if (!email || !password) {
       showLoginError("Please fill in all fields!");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];
        const user = users.find(u => u.email === email);

        if (!user) {
        showLoginError("Incorrect email or password.");
            return;
        }

        const hashedPassword = await hashPassword(password);

        if (user.passwordHash !== hashedPassword) {
           showLoginError("Incorrect email or password.");
            return;
        }

        if (user.status !== "Active") {
            showLoginError("Your account is suspended. Please contact support.");
            return;
        }

        if (user.role !== "Driver" && user.role !== "Admin") {
            showLoginError("Invalid account role!")
            return;
        }

        localStorage.setItem("currentUser", user.email);
        if (user.role === "Driver") {
            window.location.href = "HOME.html";
        } else if (user.role === "Admin") {
            window.location.href = "AdminDashboard.html";
        }
    });
}

const forgetForm = document.getElementById("forgetForm");
const resetForm = document.getElementById("resetForm");

const forgotError = document.getElementById("forgotError");
const forgotErrorText = document.getElementById("message");
const resetSuccess = document.getElementById("resetSuccess");

let resetEmail = "";

function showForgotError(message) {
    forgotErrorText.textContent = message;
    forgotError.hidden = false;
}

function clearForgotError() {
    forgotError.hidden = true;
    forgotErrorText.textContent = "";
}

if (forgetForm && resetForm) {

    forgetForm.addEventListener("submit", function(event) {
        event.preventDefault();

        clearForgotError();

        const emailInput = document.getElementById("email");
        const email = emailInput.value.trim().toLowerCase();

        if (!email) {
            showForgotError("Please enter your email!");
            return;
        }

        if (emailInput.validity.typeMismatch) {
            showForgotError("Please enter a valid email address!");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];

        const user = users.find(u => u.email === email);

        if (!user) {
            showForgotError("Email not found!");
            return;
        }

        resetEmail = email;

        forgetForm.hidden = true;
        resetForm.hidden = false;
    });

    resetForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        clearForgotError();

        const newPassword = document.getElementById("newPassword").value;

        const confirmNewPassword = document.getElementById("confirmNewPassword").value;

        if (!newPassword || !confirmNewPassword) {
            showForgotError("Please fill in all fields!");
            return;
        }

        if (newPassword.length < 8) {
            showForgotError("Password must be at least 8 characters!");
            return;
        }

        if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
            showForgotError("Password must contain letters and numbers!");
            return;
        }

        if (newPassword !== confirmNewPassword) {
            showForgotError("Passwords do not match!");
            return;
        }

        if (!resetEmail) {
            showForgotError("Please enter your email first!");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];

        const user = users.find(u => u.email === resetEmail);

        if (!user) {
            showForgotError("Account not found!");
            return;
        }

        const submitButton = resetForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;

        try {
            const hashedPassword = await hashPassword(newPassword);

            user.passwordHash = hashedPassword;

            localStorage.setItem("users", JSON.stringify(users));

            resetEmail = "";

            resetSuccess.hidden = false;

            setTimeout(function() {
                window.location.href = "Login.html";
            }, 2000);

        } catch (error) {
            showForgotError("Unable to reset password. Please try again!");
            submitButton.disabled = false;
        }
    });
}
const togglePassword = document.getElementById("togglePassword");
const passwordInput = document.getElementById("password");
const eyeIcon = document.getElementById("eyeIcon");

if (togglePassword) {
    togglePassword.addEventListener("click", function () {
        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            eyeIcon.src = "assests/Icons/eye.svg";
            togglePassword.setAttribute("aria-label", "Hide password");
        } else {
            passwordInput.type = "password";
            eyeIcon.src = "assests/Icons/eye-off.svg";
            togglePassword.setAttribute("aria-label", "Show password");
        }
    });
}
const toggleConfirmPassword = document.getElementById("toggleConfirmPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");
const confirmEyeIcon = document.getElementById("confirmEyeIcon");
if(toggleConfirmPassword){ 
    toggleConfirmPassword.addEventListener("click", function(){
          if(confirmPasswordInput.type==="password"){
            confirmPasswordInput.type ="text";
            confirmEyeIcon.src="assests/Icons/eye.svg";
            toggleConfirmPassword.setAttribute("aria-label", "Hide password");
          }else{
            confirmPasswordInput.type="password";
            confirmEyeIcon.src="assests/Icons/eye-off.svg";
            toggleConfirmPassword.setAttribute("aria-label", "Show password");
          }
    });
}
const toggleNewPassword = document.getElementById("toggleNewPassword");
const newPasswordInput = document.getElementById("newPassword");
const newEyeIcon = document.getElementById("newEyeIcon");

if (toggleNewPassword) {
    toggleNewPassword.addEventListener("click", function() {

        if (newPasswordInput.type === "password") {

            newPasswordInput.type = "text";
            newEyeIcon.src = "assests/Icons/eye.svg";
            toggleNewPassword.setAttribute("aria-label", "Hide password");

        } else {

            newPasswordInput.type = "password";
            newEyeIcon.src = "assests/Icons/eye-off.svg";
            toggleNewPassword.setAttribute("aria-label", "Show password");

        }
    });
}

const toggleConfirmNewPassword = document.getElementById("toggleConfirmNewPassword");
const confirmNewPasswordInput = document.getElementById("confirmNewPassword");
const confirmNewEyeIcon = document.getElementById("confirmNewEyeIcon");

if (toggleConfirmNewPassword) {
    toggleConfirmNewPassword.addEventListener("click", function() {

        if (confirmNewPasswordInput.type === "password") {

            confirmNewPasswordInput.type = "text";
            confirmNewEyeIcon.src = "assests/Icons/eye.svg";
            toggleConfirmNewPassword.setAttribute("aria-label", "Hide password");

        } else {

            confirmNewPasswordInput.type = "password";
            confirmNewEyeIcon.src = "assests/Icons/eye-off.svg";
            toggleConfirmNewPassword.setAttribute("aria-label", "Show password");

        }
    });
}
async function createDemoAdmin() {
    const users = JSON.parse(localStorage.getItem("users")) || [];

    const email = "admin@gmail.com";

    if (users.some(u => u.email === email)) {
        return;
    }

    const admin = {
        name: "Demo Admin",
        email: email,
        phoneNumber: "0500000000",
        role: "Admin",
        status: "Active",
        passwordHash: await hashPassword("DemoAdmin123"),
        vehicles: [],
        paymentMethods: []
    };

    users.push(admin);
    localStorage.setItem("users", JSON.stringify(users));
}

createDemoAdmin();
document.addEventListener("DOMContentLoaded", function () {

    const page = document.body;
    if (!page.classList.contains("login-page") && !page.classList.contains("register-page")) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;
    const brand = document.querySelector(".brand-section");
    const formSection = document.querySelector(".form-section");
    const carImage = document.querySelector(".brand-image");

    page.classList.add("vv-auth");

    if (carImage) {
        let chargers = [];
        try { chargers = JSON.parse(localStorage.getItem("chargers")) || []; } catch (error) { chargers = []; }
        const free = chargers.filter(c => c.status === "Available").length;

        const car = document.createElement("div");
        car.className = "vv-car";
        carImage.before(car);
        car.appendChild(carImage);
        car.insertAdjacentHTML("beforeend",
            '<span class="vv-charge-glow"></span>' +
            '<span class="vv-charge-bar"></span>' +
            '<span class="vv-bolt-glow"></span>' +
            '<span class="vv-car-spark s1"></span><span class="vv-car-spark s2"></span><span class="vv-car-spark s3"></span>');

        if (chargers.length) {
            car.insertAdjacentHTML("beforeend",
                '<div class="vv-ring">' +
                    '<svg viewBox="0 0 120 120">' +
                        '<defs><linearGradient id="vvRingGradient" x1="0" x2="1">' +
                            '<stop offset="0" stop-color="#0E9F6E"/><stop offset="1" stop-color="#FFC933"/>' +
                        '</linearGradient></defs>' +
                        '<circle class="track" cx="60" cy="60" r="50"/>' +
                        '<circle class="bar" cx="60" cy="60" r="50"/>' +
                    '</svg>' +
                    '<div class="ring-text"><strong>0/' + chargers.length + '</strong><small>chargers free</small></div>' +
                '</div>');

            const number = car.querySelector(".vv-ring strong");

            setTimeout(function () {
                car.querySelector(".vv-ring .bar").style.strokeDashoffset = 314 * (1 - free / chargers.length);

                if (reduceMotion) {
                    number.textContent = free + "/" + chargers.length;
                    return;
                }
                const start = performance.now();
                (function step(now) {
                    const progress = Math.min((now - start) / 1100, 1);
                    number.textContent = Math.round(free * (1 - Math.pow(1 - progress, 3))) + "/" + chargers.length;
                    if (progress < 1) requestAnimationFrame(step);
                })(start);
            }, 500);
        }

        if (brand && hasMouse && !reduceMotion) {
            brand.addEventListener("mousemove", function (event) {
                const box = brand.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width - 0.5;
                const y = (event.clientY - box.top) / box.height - 0.5;
                car.style.setProperty("--px", (x * 16).toFixed(1) + "px");
                car.style.setProperty("--py", (y * 10).toFixed(1) + "px");
            });
            brand.addEventListener("mouseleave", function () {
                car.style.setProperty("--px", "0px");
                car.style.setProperty("--py", "0px");
            });
        }
    }

    if (formSection) {
        const blobs = document.createElement("div");
        blobs.className = "vv-blobs";
        blobs.setAttribute("aria-hidden", "true");
        blobs.innerHTML = "<span></span><span></span><span></span>";
        formSection.prepend(blobs);

        if (hasMouse && !reduceMotion) {
            formSection.addEventListener("mousemove", function (event) {
                const box = formSection.getBoundingClientRect();
                formSection.style.setProperty("--mx", (event.clientX - box.left).toFixed(0) + "px");
                formSection.style.setProperty("--my", (event.clientY - box.top).toFixed(0) + "px");
                formSection.classList.add("is-hover");
            });
            formSection.addEventListener("mouseleave", function () {
                formSection.classList.remove("is-hover");
            });
        }
    }

    const title = document.querySelector(".login-page .login-content h2");
    if (title && !title.querySelector(".vv-wave")) {
        title.insertAdjacentHTML("beforeend", ' <span class="vv-wave">👋</span>');
    }

    if (!reduceMotion) {
        const items = [];
        document.querySelectorAll(".login-content > *").forEach(function (child) {
            if (child.tagName === "FORM") {
                Array.from(child.children).forEach(function (field) { if (!field.hidden) items.push(field); });
            } else {
                items.push(child);
            }
        });
        items.forEach(function (item, index) {
            item.classList.add("vv-reveal");
            item.style.setProperty("--i", index);
        });

        document.querySelectorAll(".brand-logo, .brand-tag, .brand-content h2, .brand-content > p")
            .forEach(function (item, index) {
                item.classList.add("vv-reveal");
                item.style.setProperty("--i", index);
            });
    }
});
document.addEventListener("DOMContentLoaded", function () {

    const page = document.body;
    if (!page.classList.contains("forgot-page")) return;

    const card = document.querySelector(".forgot-card");
    if (!card) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;
    const emailStep = document.getElementById("forgetForm");
    const resetStep = document.getElementById("resetForm");
    const errorBox = document.getElementById("forgotError");
    const successBox = document.getElementById("resetSuccess");

    page.classList.add("vv-auth", "vv-forgot");

    const blobs = document.createElement("div");
    blobs.className = "vv-blobs";
    blobs.setAttribute("aria-hidden", "true");
    blobs.innerHTML = "<span></span><span></span><span></span>";
    page.prepend(blobs);

    if (hasMouse && !reduceMotion) {
        card.addEventListener("mousemove", function (event) {
            const box = card.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height;
            card.classList.add("is-hover");
            card.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
            card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
        card.addEventListener("mouseleave", function () {
            card.classList.remove("is-hover");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    }

    if (emailStep && resetStep) {
        new MutationObserver(function () {
            if (resetStep.hidden || reduceMotion) return;

            const leaving = emailStep.cloneNode(true);
            leaving.removeAttribute("id");
            leaving.hidden = false;
            leaving.setAttribute("aria-hidden", "true");
            leaving.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
                        leaving.classList.add("vv-step-out");
            card.appendChild(leaving);
            leaving.addEventListener("animationend", function () { leaving.remove(); });

            resetStep.classList.remove("vv-step-in");
            void resetStep.offsetWidth;
            resetStep.classList.add("vv-step-in");
        }).observe(resetStep, { attributes: true, attributeFilter: ["hidden"] });
    }

    if (errorBox) {
        new MutationObserver(function () {
            if (errorBox.hidden) return;
            errorBox.classList.remove("vv-shake");
            void errorBox.offsetWidth;
            errorBox.classList.add("vv-shake");
        }).observe(errorBox, { attributes: true, attributeFilter: ["hidden"] });
    }

    if (successBox) {
        new MutationObserver(function () {
            if (successBox.hidden) return;
            const icon = resetStep && resetStep.querySelector(".auth-icon");
            if (!icon) return;
            icon.querySelector("img").src = "assests/Icons/check.svg";
            icon.classList.add("vv-done");
        }).observe(successBox, { attributes: true, attributeFilter: ["hidden"] });
    }
});
const AUTH_AR = {
    "Vroom - Login": "تسجيل الدخول | Vroom Vroom",
    "Vroom-Register": "إنشاء حساب | Vroom Vroom",
    "Vroom - Forgot Password": "نسيت كلمة المرور | Vroom Vroom",
    "logo": "الشعار",
    "Electric vehicle": "سيارة كهربائية",
    "ELECTRIC MOBILITY": "التنقل الكهربائي",
    "Every journey": "كل رحلة",
    "starts here.": "تبدأ من هنا.",
    "Your EV charging experience, simplified.": "تجربة شحن سيارتك الكهربائية، ببساطة.",
    "Find charging stations and book your charging sessions!": "اعثر على محطات الشحن واحجز جلسات الشحن!",
    "chargers free": "شواحن متاحة",

    "EV charging, made simple": "شحن السيارات الكهربائية، ببساطة",
    "Welcome back": "مرحباً بعودتك",
    "Sign in to continue your charging journey.": "سجّل دخولك لمتابعة رحلة الشحن.",
    "Email address": "البريد الإلكتروني",
    "Password": "كلمة المرور",
    "Enter your password": "أدخل كلمة المرور",
    "Show password": "إظهار كلمة المرور",
    "Hide password": "إخفاء كلمة المرور",
    "Forgot password?": "نسيت كلمة المرور؟",
    "Login": "تسجيل الدخول",
    "New to Vroom Vroom?": "جديد على Vroom Vroom؟",
    "Create an account": "إنشاء حساب",

    "Get started with Vroom Vroom": "ابدأ مع Vroom Vroom",
    "Enter your details to create your account.": "أدخل بياناتك لإنشاء حسابك.",
    "Full name": "الاسم الكامل",
    "Enter your full name": "أدخل اسمك الكامل",
    "Enter your email": "أدخل بريدك الإلكتروني",
    "Phone number": "رقم الجوال",
    "Enter a 10-digit phone number.": "أدخل رقم جوال من 10 أرقام.",
    "Use at least 8 characters.": "استخدم 8 أحرف على الأقل.",
    "Confirm password": "تأكيد كلمة المرور",
    "Confirm your password": "أعد إدخال كلمة المرور",
    "Create account": "إنشاء الحساب",
    "Already have an account?": "لديك حساب بالفعل؟",
    "Login here": "سجّل الدخول",

    "Forgot your password?": "نسيت كلمة المرور؟",
    "Enter the email address associated with your account.": "أدخل البريد الإلكتروني المرتبط بحسابك.",
    "Continue": "متابعة",
    "Back to sign in": "العودة لتسجيل الدخول",
    "Reset password": "إعادة تعيين كلمة المرور",
    "Choose a new password for your account.": "اختر كلمة مرور جديدة لحسابك.",
    "New password": "كلمة المرور الجديدة",
    "Enter new password": "أدخل كلمة المرور الجديدة",
    "Confirm new password": "تأكيد كلمة المرور الجديدة",
    "Password reset successfully!": "تم تغيير كلمة المرور بنجاح!",

    "Please fill in all fields!": "يرجى تعبئة جميع الحقول!",
    "Name must contain letters only (at least 3)!": "يجب أن يحتوي الاسم على أحرف فقط (3 على الأقل)!",
    "Password must be at least 8 characters!": "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل!",
    "Password must contain letters and numbers!": "يجب أن تحتوي كلمة المرور على أحرف وأرقام!",
    "Passwords do not match!": "كلمتا المرور غير متطابقتين!",
    "Phone number must start with 05 and contain 10 digits!": "يجب أن يبدأ رقم الجوال بـ 05 ويتكون من 10 أرقام!",
    "Email already exists!": "البريد الإلكتروني مستخدم مسبقاً!",
    "Account created successfully!": "تم إنشاء الحساب بنجاح!",
    "Incorrect email or password.": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "Your account is suspended. Please contact support.": "حسابك موقوف. يرجى التواصل مع الدعم.",
    "Invalid account role!": "نوع الحساب غير صالح!",
    "Please enter your email!": "يرجى إدخال بريدك الإلكتروني!",
    "Please enter a valid email address!": "يرجى إدخال بريد إلكتروني صحيح!",
    "Email not found!": "البريد الإلكتروني غير موجود!",
    "Please enter your email first!": "يرجى إدخال بريدك الإلكتروني أولاً!",
    "Account not found!": "الحساب غير موجود!",
    "Unable to reset password. Please try again!": "تعذّر تغيير كلمة المرور. حاول مرة أخرى!"
};

const authArabic = localStorage.getItem("lang") === "ar";

function authTranslate(text) {
    const clean = text.trim().replace(/\s+/g, " ");
    const result = AUTH_AR[clean];
    if (!clean || result === undefined) return text;
    return text.match(/^\s*/)[0] + result + text.match(/\s*$/)[0];
}

if (authArabic && document.body.classList.contains("auth-page")) {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
}

document.addEventListener("DOMContentLoaded", function () {

    const page = document.body;
        if (!page.classList.contains("auth-page")) return;

    const place = document.querySelector(".forgot-header") || document.querySelector(".form-section");
    if (place) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "vv-lang-toggle vv-auth-lang";
        button.textContent = authArabic ? "English" : "العربية";
        button.addEventListener("click", function () {
            localStorage.setItem("lang", authArabic ? "en" : "ar");
            window.location.reload();
        });
        place.appendChild(button);
    }

    if (!authArabic) return;

    function translateNode(root) {
        if (root.nodeType === Node.TEXT_NODE) {
            const translated = authTranslate(root.nodeValue);
            if (translated !== root.nodeValue) root.nodeValue = translated;
            return;
        }
        if (root.nodeType !== Node.ELEMENT_NODE) return;
        if (["SCRIPT", "STYLE"].includes(root.tagName)) return;

        ["placeholder", "aria-label", "alt"].forEach(function (attribute) {
            const value = root.getAttribute(attribute);
            if (value) {
                const translated = authTranslate(value);
                if (translated !== value) root.setAttribute(attribute, translated);
            }
        });

        root.childNodes.forEach(translateNode);
    }

    document.title = authTranslate(document.title);
    translateNode(page);

    new MutationObserver(function (changes) {
        changes.forEach(function (change) {
            if (change.type === "childList") change.addedNodes.forEach(translateNode);
            else translateNode(change.target);
        });
    }).observe(page, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["placeholder", "aria-label", "alt"]
    });
});