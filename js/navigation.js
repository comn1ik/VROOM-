const mobileMenuButton =
    document.querySelector(".mobile-menu-btn");

const mobileSidebar =
    document.querySelector(".profile-sidebar");

if (mobileMenuButton && mobileSidebar) {

    mobileMenuButton.addEventListener("click", function () {

        const isOpen =
            mobileSidebar.classList.toggle("open");

        mobileMenuButton.textContent =
            isOpen ? "✕" : "☰";

        mobileMenuButton.setAttribute(
            "aria-expanded", isOpen
        );
    });
}


// ===== Logout (pages whose own script has no logout) =====

const navLogoutButton = document.querySelector("#logoutbtn[data-nav-logout]");

if (navLogoutButton) {
    navLogoutButton.addEventListener("click", function () {
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    });
}
const driverNav = document.querySelector(".profile-nav");

if (driverNav && !driverNav.querySelector('a[href="HOME.html"]')) {
    const label = function (key, english) {
        return typeof t === "function" ? t(key) : english;
    };

    driverNav.insertAdjacentHTML("afterbegin",
        '<a class="nav-link" href="HOME.html">' +
            '<img src="assests/Icons/house.svg" alt="">' +
            '<span>' + label("nav.home", "Home") + '</span>' +
        '</a>' +
        '<a class="nav-link" href="Stations.html">' +
            '<img src="assests/Icons/map-pin.svg" alt="">' +
            '<span>' + label("nav.stations", "Find Stations") + '</span>' +
        '</a>' +
        '<div class="nav-divider" style="height:1px;background-color:#1E3A56;margin:6px 4px"></div>'
    );
}

document.addEventListener("DOMContentLoaded", function () {

    const body = document.body;
    if (!body.classList.contains("profile-page") || body.classList.contains("station-page")) return;

    const main = document.querySelector(".profile-content");
    if (!main) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;

    body.classList.add("vv-theme");

    let banner = main.querySelector(":scope > .page-heading");

    if (!banner) {
        const title = main.querySelector(":scope > h1");
        if (title) {
            banner = document.createElement("div");
            title.before(banner);
            banner.appendChild(title);

            const description = banner.nextElementSibling;
            if (description && description.classList.contains("profile-description")) {
                banner.appendChild(description);
            }
        }
    }

    const pageIcons = {
        "profile": "user",
        "vehicle_payment": "car-front",
        "reservations": "calendar",
        "history": "battery-charging",
        "booking": "calendar",
        "confirmation": "circle-check",
        "checkin": "map-pin",
        "charging": "battery-charging",
        "payment": "credit-card",
        "receipt": "circle-check"
    };
    const pageName = location.pathname.split("/").pop().replace(".html", "").toLowerCase();

    if (banner) {
        banner.classList.add("vv-banner");
        banner.style.setProperty("--vv-icon", 'url("' + new URL("assests/Icons/" + (pageIcons[pageName] || "zap") + ".svg", location.href).href + '")');
    }

    const tabs = main.querySelector(".reservation-tabs");
    const message = document.getElementById("pageMessage");
    if (tabs && message) tabs.after(message);

    if (banner) {
        let next = banner.nextElementSibling;
        while (next && (next.hidden || next.offsetHeight === 0)) next = next.nextElementSibling;

        if (next) {
            banner.classList.add("has-overlap");
            next.classList.add("vv-overlap");
        }
    }

    const BOXES = ".profile-user, .profile-card, .reservation-card, .payment-card, .history-actions, " +
                  ".checkin-note, .charging-note, .payment-actions";

    let shownBefore = new WeakSet();

    function animateBoxes() {
        let index = 0;

        main.querySelectorAll(BOXES).forEach(function (box) {
            if (shownBefore.has(box)) return;
            shownBefore.add(box);

            if (!reduceMotion) {
                box.classList.add("vv-new");
                box.style.setProperty("--i", Math.min(index, 6));
                index++;
            }
        });
    }

    const TILT_CARDS = ".history-card, .saved-card";

    function markTiltCards() {
        main.querySelectorAll(TILT_CARDS).forEach(card => card.classList.add("vv-tilt"));
    }

    const MAX_TILT = 5;

    if (hasMouse && !reduceMotion) {
        main.addEventListener("mousemove", function (event) {
            const card = event.target.closest(".vv-tilt");
            if (!card) return;

            const box = card.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height;

            card.classList.add("is-hover");
            card.style.setProperty("--ry", ((x - 0.5) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - y) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });

        main.addEventListener("mouseout", function (event) {
            const card = event.target.closest(".vv-tilt");
            if (!card || card.contains(event.relatedTarget)) return;

            card.classList.remove("is-hover");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    }

    function cardReservationId(card) {
        const row = Array.from(card.querySelectorAll("p"))
                .find(p => /^(Reservation ID|رقم الحجز)/.test(p.textContent.trim()));
        const value = row && row.querySelector("span");
        return value ? value.textContent.trim() : "";
    }

    function countdownText(reservation) {
        if (typeof getReservationStart !== "function") return null;

        const start = getReservationStart(reservation);
        const minutes = Math.round((start - new Date()) / 60000);

        if (minutes > 24 * 60) {
            const days = Math.round(minutes / (24 * 60));
            return { text: "Starts in " + days + (days === 1 ? " day" : " days"), now: false };
        }
        if (minutes > 60) {
            return { text: "Starts in " + Math.floor(minutes / 60) + " h " + (minutes % 60) + " min", now: false };
        }
        if (minutes > 0) {
            return { text: "Starts in " + minutes + " min", now: false };
        }
        if (minutes > -10) {
            return { text: "Check in now · " + (10 + minutes) + " min left", now: true };
        }
        return null;
    }

    function decorateReservationCards() {
        main.querySelectorAll(".booking-card").forEach(function (card) {
            const heading = card.querySelector(".history-heading");

            if (heading && !heading.querySelector(".vv-card-icon")) {
                heading.insertAdjacentHTML("afterbegin",
                    '<span class="vv-card-icon"><img src="assests/Icons/zap.svg" alt=""></span>');
            }

            const old = card.querySelector(".vv-countdown");
            if (old) old.remove();

            if (typeof findReservation !== "function") return;
            const reservation = findReservation(cardReservationId(card));
            if (!reservation || reservation.reservationStatus !== "Confirmed") return;

            const info = countdownText(reservation);
            if (!info || !heading) return;

            const chip = document.createElement("span");
            chip.className = "vv-countdown" + (info.now ? " is-now" : "");
            chip.textContent = info.text;
            heading.after(chip);
        });
    }

    function refresh() {
        markTiltCards();
        decorateReservationCards();
        animateBoxes();
    }

    refresh();

    ["reservationList", "historyList", "vehicleList", "paymentList"].forEach(function (id) {
        const list = document.getElementById(id);
        if (list) new MutationObserver(refresh).observe(list, { childList: true });
    });

    if (document.getElementById("reservationList")) {
        setInterval(decorateReservationCards, 30000);
    }
});
const VV_AR = {
    "Home": "الرئيسية",
    "Find Stations": "البحث عن محطات",
    "My Profile": "ملفي الشخصي",
    "Vehicles & Payment": "السيارات والدفع",
    "Reservations": "الحجوزات",
    "Charging History": "سجل الشحن",
    "Logout": "تسجيل الخروج",
    "Toggle navigation": "فتح القائمة",
    "Vroom Logo": "شعار Vroom",
    "Vroom Vroom logo": "شعار Vroom Vroom",

    "Vroom - Profile": "ملفي الشخصي | Vroom Vroom",
    "Vroom - Vehicles & Payment Methods": "السيارات والدفع | Vroom Vroom",
    "My Reservations | Vroom Vroom": "حجوزاتي | Vroom Vroom",
    "Charging History | Vroom Vroom": "سجل الشحن | Vroom Vroom",
    "Reserve a Charger | Vroom Vroom": "احجز شاحن | Vroom Vroom",
    "Booking Confirmation | Vroom Vroom": "تأكيد الحجز | Vroom Vroom",
    "Check-in | Vroom Vroom": "تسجيل الوصول | Vroom Vroom",
    "Charging Session | Vroom Vroom": "جلسة الشحن | Vroom Vroom",
    "Payment | Vroom Vroom": "الدفع | Vroom Vroom",
    "Receipt | Vroom Vroom": "الإيصال | Vroom Vroom",

    "Manage your personal information.": "إدارة معلوماتك الشخصية.",
    "Driver account": "حساب سائق",
    "Personal Information": "المعلومات الشخصية",
    "Select Edit profile to make changes.": "اضغط تعديل الملف لإجراء تغييرات.",
    "Full Name": "الاسم الكامل",
    "Email Address": "البريد الإلكتروني",
    "Phone Number": "رقم الجوال",
    "Edit Profile": "تعديل الملف",
    "Save Changes": "حفظ التغييرات",
    "Profile updated successfully!": "تم تحديث الملف بنجاح!",
    "Please click Edit Profile first.": "اضغط تعديل الملف أولاً.",
    "Please fill in all fields.": "يرجى تعبئة جميع الحقول.",
    "Please enter a valid email address.": "يرجى إدخال بريد إلكتروني صحيح.",
    "Email already exists. Please use a different email.": "البريد مستخدم مسبقاً. استخدم بريداً آخر.",
    "Name must contain letters only (at least 3).": "يجب أن يحتوي الاسم على أحرف فقط (3 على الأقل).",
    "Phone number must start with 05 and contain 10 digits.": "يجب أن يبدأ رقم الجوال بـ 05 ويتكون من 10 أرقام.",
    "You are not logged in. Please log in to access your profile.": "أنت غير مسجل الدخول. سجّل الدخول للوصول إلى ملفك.",
    "Your account is suspended. Please contact support.": "حسابك موقوف. يرجى التواصل مع الدعم.",
    "Account not found.": "الحساب غير موجود.",
    "Access denied.": "تم رفض الوصول.",

    "Vehicles & Payment Methods": "السيارات ووسائل الدفع",
    "Manage your vehicles and payment methods.": "إدارة سياراتك ووسائل الدفع.",
    "My Vehicles": "سياراتي",
    "Add and manage your electric vehicles.": "أضف سياراتك الكهربائية وأدرها.",
    "Vehicle Name": "اسم السيارة",
    "Plate Number": "رقم اللوحة",
    "Connector Type": "نوع الموصل",
    "Battery Capacity (kWh)": "سعة البطارية (ك.و.س)",
    "Enter vehicle name": "أدخل اسم السيارة",
    "e.g. 1234 ABC": "مثال: 1234 ABC",
    "Select connector type": "اختر نوع الموصل",
    "Add Vehicle": "إضافة سيارة",
    "Saved Vehicles": "السيارات المحفوظة",
    "No vehicles added yet.": "لم تتم إضافة سيارات بعد.",
    "Payment Methods": "وسائل الدفع",
    "Manage your payment methods.": "إدارة وسائل الدفع.",
    "Payment Method": "وسيلة الدفع",
    "Select payment method": "اختر وسيلة الدفع",
    "Cardholder Name": "اسم حامل البطاقة",
    "Enter cardholder name": "أدخل اسم حامل البطاقة",
    "Card Number": "رقم البطاقة",
    "Expiry Date": "تاريخ الانتهاء",
    "MM/YYYY": "شهر/سنة",
    "For testing only. Do not enter real card details.": "للتجربة فقط. لا تدخل بيانات بطاقة حقيقية.",
    "Use 12 zeros followed by 4 fictional digits.": "استخدم 12 صفراً ثم 4 أرقام وهمية.",
    "Use a fictional number such as 0000 0000 0000 1234.": "استخدم رقماً وهمياً مثل 0000 0000 0000 1234.",
    "Add Payment Method": "إضافة وسيلة دفع",
    "Saved Payment Methods": "وسائل الدفع المحفوظة",
    "No payment methods added yet.": "لم تتم إضافة وسائل دفع بعد.",
    "Edit": "تعديل",
    "Delete": "حذف",
    "Cancel": "إلغاء",
    "Not specified": "غير محدد",
    "Mada": "مدى",
    "Delete vehicle?": "حذف السيارة؟",
    "Delete payment method?": "حذف وسيلة الدفع؟",
    "Are you sure you want to delete this vehicle? This action cannot be undone.": "هل أنت متأكد من حذف هذه السيارة؟ لا يمكن التراجع عن ذلك.",
    "Are you sure you want to delete this payment method? This action cannot be undone.": "هل أنت متأكد من حذف وسيلة الدفع؟ لا يمكن التراجع عن ذلك.",
    "Vehicle added successfully!": "تمت إضافة السيارة بنجاح!",
    "Vehicle updated successfully!": "تم تحديث السيارة بنجاح!",
    "Vehicle deleted successfully!": "تم حذف السيارة بنجاح!",
    "Payment method added successfully!": "تمت إضافة وسيلة الدفع بنجاح!",
    "Payment method updated successfully!": "تم تحديث وسيلة الدفع بنجاح!",
    "Payment method deleted successfully!": "تم حذف وسيلة الدفع بنجاح!",
    "Vehicle name must be between 2 and 30 characters.": "يجب أن يكون اسم السيارة بين 2 و30 حرفاً.",
    "Plate number must be 1-4 digits followed by 3 letters (e.g. 1234 ABC).": "يجب أن يتكون رقم اللوحة من 1-4 أرقام ثم 3 أحرف (مثال: 1234 ABC).",
    "This plate number is already added.": "رقم اللوحة مضاف مسبقاً.",
    "Please select a valid connector type.": "يرجى اختيار نوع موصل صحيح.",
    "Battery capacity must be a whole number between 10 and 200 kWh.": "يجب أن تكون سعة البطارية رقماً صحيحاً بين 10 و200 ك.و.س.",
    "Please select a valid payment method.": "يرجى اختيار وسيلة دفع صحيحة.",
    "Cardholder name must contain letters only (at least 3).": "يجب أن يحتوي اسم حامل البطاقة على أحرف فقط (3 على الأقل).",
    "Please enter a valid expiry date in MM/YYYY format.": "يرجى إدخال تاريخ انتهاء صحيح بصيغة شهر/سنة.",
    "Expiry date cannot be more than 10 years from now.": "لا يمكن أن يكون تاريخ الانتهاء بعد أكثر من 10 سنوات.",
    "The card has expired.": "انتهت صلاحية البطاقة.",
    "This card is already saved.": "هذه البطاقة محفوظة مسبقاً.",
    "Please save or cancel the current edit first.": "يرجى حفظ التعديل الحالي أو إلغاؤه أولاً.",
    "Please save or cancel the current edit before deleting.": "يرجى حفظ التعديل الحالي أو إلغاؤه قبل الحذف.",

    "My Reservations": "حجوزاتي",
    "View, modify or cancel your charging reservations.": "اعرض حجوزات الشحن أو عدّلها أو ألغِها.",
    "+ New Reservation": "+ حجز جديد",
    "Upcoming": "القادمة",
    "Past & Cancelled": "السابقة والملغاة",
    "No upcoming reservations": "لا توجد حجوزات قادمة",
    "Reserve a charger and it will appear here.": "احجز شاحناً وسيظهر هنا.",
    "No past reservations": "لا توجد حجوزات سابقة",
    "Completed and cancelled reservations will appear here.": "ستظهر هنا الحجوزات المكتملة والملغاة.",
    "Reserve a Charger": "احجز شاحن",
    "Reservations are cancelled automatically if you do not check in within 10 minutes of the start time.": "يُلغى الحجز تلقائياً إذا لم تسجّل وصولك خلال 10 دقائق من وقت البدء.",
    "Reservation ID": "رقم الحجز",
    "Charger": "الشاحن",
    "Vehicle": "السيارة",
    "Reason": "السبب",
    "Reason:": "السبب:",
    "Estimated Cost": "التكلفة التقديرية",
    "Total Paid": "المبلغ المدفوع",
    "Check in": "تسجيل الوصول",
    "Modify": "تعديل",
    "View confirmation": "عرض التأكيد",
    "Simulate no-show (demo)": "محاكاة عدم الحضور (تجربة)",
    "Continue Charging": "متابعة الشحن",
    "Pay Now": "ادفع الآن",
    "View Receipt": "عرض الإيصال",
    "Book Again": "احجز مرة أخرى",
    "Cancel reservation?": "إلغاء الحجز؟",
    "Keep it": "الإبقاء عليه",
    "Cancel Reservation": "إلغاء الحجز",
    "Cancelled by the driver": "ألغاه السائق",
    "This reservation can no longer be cancelled.": "لم يعد بالإمكان إلغاء هذا الحجز.",

    "Confirmed": "مؤكد",
    "In Progress": "قيد الشحن",
    "Awaiting Payment": "بانتظار الدفع",
    "Completed": "مكتمل",
    "Cancelled": "ملغي",
    "No-show": "لم يحضر",
    "Available": "متاح",
    "Reserved": "محجوز",
    "Occupied": "مشغول",
    "Out of Service": "خارج الخدمة",
    "Not compatible": "غير متوافق",
    "Paid": "مدفوع",
    "Unpaid": "غير مدفوع",
    "✓ Confirmed": "✓ مؤكد",
    "✓ Paid": "✓ مدفوع",

    "View your previous charging sessions.": "اعرض جلسات الشحن السابقة.",
    "No charging history yet": "لا يوجد سجل شحن بعد",
    "Your completed charging sessions will appear here.": "ستظهر هنا جلسات الشحن المكتملة.",
    "Back to Home": "العودة إلى الرئيسية",

    "Choose a station, a charger and a time window for your charging session.": "اختر المحطة والشاحن ووقت جلسة الشحن.",
    "Modify Reservation": "تعديل الحجز",
    "Station & Charger": "المحطة والشاحن",
    "Select where you want to charge.": "اختر المكان الذي تريد الشحن فيه.",
    "Charging Station": "محطة الشحن",
    "Select a station": "اختر محطة",
    "Select a station to see its chargers.": "اختر محطة لعرض شواحنها.",
    "This station has no chargers yet.": "لا توجد شواحن في هذه المحطة بعد.",
    "Vehicle & Time": "السيارة والوقت",
    "Select a vehicle": "اختر سيارة",
    "Current Battery Level (%)": "مستوى البطارية الحالي (%)",
    "Date": "التاريخ",
    "Start Time": "وقت البدء",
    "Start now": "ابدأ الآن",
    "Duration": "المدة",
    "End Time": "وقت الانتهاء",
    "30 minutes": "30 دقيقة",
    "1 hour": "ساعة",
    "1 hour 30 minutes": "ساعة و30 دقيقة",
    "2 hours": "ساعتان",
    "Reservation Summary": "ملخص الحجز",
    "Station:": "المحطة:",
    "Charger:": "الشاحن:",
    "Vehicle:": "السيارة:",
    "Date:": "التاريخ:",
    "Time:": "الوقت:",
    "Price per kWh:": "السعر لكل ك.و.س:",
    "Estimated Energy:": "الطاقة التقديرية:",
    "Confirm Reservation": "تأكيد الحجز",
    "Please check in within 10 minutes of your start time, otherwise the reservation is cancelled automatically.": "يرجى تسجيل الوصول خلال 10 دقائق من وقت البدء، وإلا يُلغى الحجز تلقائياً.",
    "Please select a charging station.": "يرجى اختيار محطة شحن.",
    "Please select a charger.": "يرجى اختيار شاحن.",
    "Please select a vehicle.": "يرجى اختيار سيارة.",
    "Please choose a date and a start time.": "يرجى اختيار التاريخ ووقت البدء.",
    "Please choose a valid duration.": "يرجى اختيار مدة صحيحة.",
    "The start time cannot be in the past.": "لا يمكن أن يكون وقت البدء في الماضي.",
    "This charger is out of service. Please choose another charger.": "هذا الشاحن خارج الخدمة. يرجى اختيار شاحن آخر.",
    "This charger is already reserved at that time. Please choose another charger or time window.": "هذا الشاحن محجوز في هذا الوقت. يرجى اختيار شاحن أو وقت آخر.",
    "You already have another reservation at this time.": "لديك حجز آخر في هذا الوقت.",
    "Battery level must be a whole number between 0 and 99.": "يجب أن يكون مستوى البطارية رقماً صحيحاً بين 0 و99.",
    "Please add a payment method in Vehicles & Payment before reserving.": "يرجى إضافة وسيلة دفع من صفحة السيارات والدفع قبل الحجز.",
    "Reservation not found.": "الحجز غير موجود.",
    "Only confirmed reservations can be modified.": "يمكن تعديل الحجوزات المؤكدة فقط.",
    "Reservation cannot be modified.": "لا يمكن تعديل الحجز.",

    "Reservation Confirmed!": "تم تأكيد الحجز!",
    "Reservation Updated!": "تم تحديث الحجز!",
    "Your charger is held for you. Keep this confirmation for your records.": "الشاحن محجوز لك. احتفظ بهذا التأكيد.",
    "Your reservation has been changed successfully.": "تم تعديل حجزك بنجاح.",
    "Booking Confirmation": "تأكيد الحجز",
    "Reservation ID:": "رقم الحجز:",
    "Time Window:": "وقت الحجز:",
    "Booked On:": "تاريخ الحجز:",
    "You're all set": "كل شيء جاهز",
    "Arrive at the station on time and check in within 10 minutes of your start time. The final cost is calculated from the energy delivered and paid with your saved payment method.": "احضر إلى المحطة في الوقت المحدد وسجّل وصولك خلال 10 دقائق من وقت البدء. تُحسب التكلفة النهائية حسب الطاقة المستهلكة وتُدفع بوسيلة الدفع المحفوظة.",
    "Go to Check-in": "الذهاب لتسجيل الوصول",
    "View My Reservations": "عرض حجوزاتي",
    "Print Confirmation": "طباعة التأكيد",
    "Reservation cancelled": "تم إلغاء الحجز",
    "This reservation was cancelled.": "تم إلغاء هذا الحجز.",
    "The charger has been released for other drivers.": "تم تحرير الشاحن للسائقين الآخرين.",
    "You can follow this session from My Reservations.": "يمكنك متابعة هذه الجلسة من حجوزاتي.",
    "Back to My Reservations": "العودة إلى حجوزاتي",

    "Check-in": "تسجيل الوصول",
    "Ready to start your charging session?": "جاهز لبدء جلسة الشحن؟",
    "Reservation Details": "تفاصيل الحجز",
    "Charger ID:": "رقم الشاحن:",
    "Connector Type:": "نوع الموصل:",
    "Reservation Date:": "تاريخ الحجز:",
    "Reservation Time:": "وقت الحجز:",
    "Charger Status:": "حالة الشاحن:",
    "Confirm Check-in": "تأكيد الوصول",
    "Please check in within 10 minutes of your reservation start time.": "يرجى تسجيل الوصول خلال 10 دقائق من وقت بدء الحجز.",
    "No confirmed reservation.": "لا يوجد حجز مؤكد.",
    "Charger is not reserved.": "الشاحن غير محجوز.",
    "Your reservation has not started yet.": "لم يبدأ وقت حجزك بعد.",
    "Check-in failed. Your reservation has expired.": "فشل تسجيل الوصول. انتهت صلاحية حجزك.",
    "Check-in successful!": "تم تسجيل الوصول بنجاح!",

    "Charging Session": "جلسة الشحن",
    "Charging in progress...": "جارٍ الشحن...",
    "Battery Level": "مستوى البطارية",
    "End Charging Session": "إنهاء جلسة الشحن",
    "Charging will automatically stop when the battery is fully charged or the reservation time ends.": "سيتوقف الشحن تلقائياً عند امتلاء البطارية أو انتهاء وقت الحجز.",
    "Session Details": "تفاصيل الجلسة",
    "Charging Duration:": "مدة الشحن:",
    "Energy Delivered:": "الطاقة المستهلكة:",
    "Current Cost:": "التكلفة الحالية:",
    "Battery fully charged!": "امتلأت البطارية!",
    "Reservation time has ended!": "انتهى وقت الحجز!",
    "Charging session ended successfully!": "انتهت جلسة الشحن بنجاح!",
    "No active charging session.": "لا توجد جلسة شحن نشطة.",

    "Payment": "الدفع",
    "Complete your charging session payment.": "أكمل دفع جلسة الشحن.",
    "Payment Summary": "ملخص الدفع",
    "Total Amount": "المبلغ الإجمالي",
    "Select a saved payment method.": "اختر وسيلة دفع محفوظة.",
    "No saved payment methods.": "لا توجد وسائل دفع محفوظة.",
    "+ Manage Payment Methods": "+ إدارة وسائل الدفع",
    "Simulated payment. No real charges will be made.": "دفع تجريبي. لن يتم خصم أي مبلغ حقيقي.",
    "Processing Payment...": "جارٍ الدفع...",
    "Payment Completed": "تم الدفع",
    "Payment successful!": "تم الدفع بنجاح!",
    "Payment failed. Please try another payment method.": "فشل الدفع. جرّب وسيلة دفع أخرى.",
    "Please select a payment method.": "يرجى اختيار وسيلة دفع.",
    "No pending payment.": "لا يوجد دفع معلّق.",

    "Payment Successful!": "تم الدفع بنجاح!",
    "Thank you for charging with Vroom Vroom.": "شكراً لشحنك مع Vroom Vroom.",
    "Charging Receipt": "إيصال الشحن",
    "Payment Date:": "تاريخ الدفع:",
    "Payment Method:": "وسيلة الدفع:",
    "Session Completed": "اكتملت الجلسة",
    "Your charging session has been completed and your payment was successful.": "اكتملت جلسة الشحن وتم الدفع بنجاح.",
    "View Charging History": "عرض سجل الشحن",
    "No completed payment found.": "لا يوجد دفع مكتمل.",

    "Please log in to continue.": "يرجى تسجيل الدخول للمتابعة.",
    "Please log in first.": "يرجى تسجيل الدخول أولاً."
};

const VV_AR_PATTERNS = [
    [/^Reservation (\S+) has been cancelled\.$/, "تم إلغاء الحجز $1."],
    [/^(\S+) cancelled automatically because there was no check-in within 10 minutes \(simulated\)\.$/, "أُلغي $1 تلقائياً لعدم تسجيل الوصول خلال 10 دقائق (محاكاة)."],
    [/^(\S+) cancelled automatically because there was no check-in within 10 minutes\.$/, "أُلغي $1 تلقائياً لعدم تسجيل الوصول خلال 10 دقائق."],
    [/^Reservation (\S+) at (.+) on (.+), (.+)\. The charger will be released for other drivers\.$/, "الحجز $1 في $2 يوم $3، $4. سيتم تحرير الشاحن للسائقين الآخرين."],
    [/^No-show: no check-in within (\d+) minutes$/, "لم يحضر: لم يسجّل الوصول خلال $1 دقائق"],
    [/^This charger \((\w+)\) is not compatible with your vehicle \((\w+)\)\.$/, "هذا الشاحن ($1) غير متوافق مع سيارتك ($2)."],
    [/^Change the charger, vehicle or time of reservation (\S+?)\.?$/, "غيّر الشاحن أو السيارة أو وقت الحجز $1."],
    [/^This reservation is (.+)\.$/, function (m, s) { return "هذا الحجز " + vvTranslate(s.charAt(0).toUpperCase() + s.slice(1)) + "."; }],
    [/^Session (.+)$/, function (m, s) { return "الجلسة " + vvTranslate(s.charAt(0).toUpperCase() + s.slice(1)); }],
    [/^Reservation (RES\d+)$/, "الحجز $1"],
    [/^Plate number: (.+)$/, "رقم اللوحة: $1"],
    [/^Starts in (\d+) h (\d+) min$/, "يبدأ بعد $1 س $2 د"],
    [/^Starts in (\d+) min$/, "يبدأ بعد $1 د"],
    [/^Starts in 1 day$/, "يبدأ بعد يوم"],
    [/^Starts in (\d+) days$/, "يبدأ بعد $1 أيام"],
    [/^Check in now · (\d+) min left$/, "سجّل وصولك الآن · باقي $1 د"],
    [/^Pay ([\d.]+) SAR$/, "ادفع $1 ر.س"],
    [/^(.+) · Open (.+)$/, function (m, a, h) { return a + " · مفتوح " + (h === "24 hours" ? "24 ساعة" : h); }]
];

const VV_DAYS = { Sun: "الأحد", Mon: "الاثنين", Tue: "الثلاثاء", Wed: "الأربعاء", Thu: "الخميس", Fri: "الجمعة", Sat: "السبت" };
const VV_MONTHS = { Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
                    Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };

function vvTranslate(text) {
    const clean = text.trim().replace(/\s+/g, " ");
    if (!clean || /\((AC|DC), \d+ kWh\)$/.test(clean)) return text;

    let result = VV_AR[clean];

    if (result === undefined) {
        for (const [pattern, replacement] of VV_AR_PATTERNS) {
            if (pattern.test(clean)) {
                result = clean.replace(pattern, replacement);
                break;
            }
        }
    }

    let value = result === undefined ? clean : result;

    value = value
        .replace(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat), (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/g,
            function (m, d, day, mon, year) { return VV_DAYS[d] + "، " + day + " " + VV_MONTHS[mon] + " " + year; })
        .replace(/(\d+(?:\.\d+)?) SAR \/ kWh/g, "$1 ر.س / ك.و.س")
        .replace(/(\d+(?:\.\d+)?) SAR\b/g, "$1 ر.س")
        .replace(/(\d+(?:\.\d+)?) kWh\b/g, "$1 ك.و.س")
        .replace(/(\d+(?:\.\d+)?) kW\b/g, "$1 ك.و")
        .replace(/ \(next day\)/g, " (اليوم التالي)")
        .replace(/(^|[^\u2066\d:])(\d{1,2}:\d{2}) - (\d{1,2}:\d{2})/g, "$1\u2066$2 - $3\u2069");

    if (value === clean) return text;
    return text.match(/^\s*/)[0] + value + text.match(/\s*$/)[0];
}

const vvIsArabic = localStorage.getItem("lang") === "ar";
const vvTeamPage = document.body.classList.contains("profile-page") &&
                   !document.body.classList.contains("station-page");

if (vvTeamPage && vvIsArabic) {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";

    const nativeAlert = window.alert.bind(window);
    const nativeConfirm = window.confirm.bind(window);
    window.alert = function (message) { nativeAlert(vvTranslate(String(message))); };
    window.confirm = function (message) { return nativeConfirm(vvTranslate(String(message))); };
}

if (vvTeamPage) {
    const header = document.querySelector(".profile-header");

    if (header && !header.querySelector("[data-lang-toggle]")) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "vv-lang-toggle";
        button.textContent = vvIsArabic ? "English" : "العربية";
        button.addEventListener("click", function () {
            localStorage.setItem("lang", vvIsArabic ? "en" : "ar");
            window.location.reload();
        });
        header.appendChild(button);
    }
}

if (vvTeamPage && vvIsArabic) {
    document.addEventListener("DOMContentLoaded", function () {

        function translateNode(root) {
            if (root.nodeType === Node.TEXT_NODE) {
                const translated = vvTranslate(root.nodeValue);
                if (translated !== root.nodeValue) root.nodeValue = translated;
                return;
            }
            if (root.nodeType !== Node.ELEMENT_NODE) return;
            if (["SCRIPT", "STYLE"].includes(root.tagName)) return;

            ["placeholder", "aria-label", "title", "alt"].forEach(function (attribute) {
                const value = root.getAttribute(attribute);
                if (value) {
                    const translated = vvTranslate(value);
                    if (translated !== value) root.setAttribute(attribute, translated);
                }
            });

            root.childNodes.forEach(translateNode);
        }

        document.title = vvTranslate(document.title);
        translateNode(document.body);

        new MutationObserver(function (changes) {
            changes.forEach(function (change) {
                if (change.type === "characterData") translateNode(change.target);
                change.addedNodes.forEach(translateNode);
            });
        }).observe(document.body, { childList: true, characterData: true, subtree: true });
    });
}


