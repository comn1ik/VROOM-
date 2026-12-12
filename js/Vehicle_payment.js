const currentUser = localStorage.getItem("currentUser");
const users = JSON.parse(localStorage.getItem("users")) || [];
const user = users.find(u => u.email === currentUser);

if (!currentUser || !user || user.status !== "Active" || user.role !== "Driver") {
    localStorage.removeItem("currentUser");
    window.location.replace("Login.html");
} else {
    if (!Array.isArray(user.vehicles)) user.vehicles = [];
    if (!Array.isArray(user.paymentMethods)) user.paymentMethods = [];

    const byId = id => document.getElementById(id);
    const vehicleForm = byId("vehicleForm");
    const vehicleList = byId("vehicleList");
    const vehicleSubmitBtn = byId("vehicleSubmitBtn");
    const vehicleCancelBtn = byId("vehicleCancelBtn");
    const vehicleNameInput = byId("vehicleName");
    const plateNumberInput = byId("plateNumber");
    const connectorTypeInput = byId("connectorType");
    const batteryCapacityInput = byId("batteryCapacity");
    const paymentForm = byId("paymentForm");
    const paymentList = byId("paymentList");
    const paymentSubmitBtn = byId("paymentSubmitBtn");
    const paymentCancelBtn = byId("paymentCancelBtn");
    const paymentMethodInput = byId("paymentMethod");
    const cardholderNameInput = byId("cardholderName");
    const cardNumberInput = byId("cardNumber");
    const expiryDateInput = byId("expiryDate");
    const logoutbtn = byId("logoutbtn");
    const deleteModal = byId("deleteModal");

    let editingIndex = -1;
    let editingPaymentIndex = -1;

    function saveUsers() {
        localStorage.setItem("users", JSON.stringify(users));
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function createIcon(fileName) {
        const icon = document.createElement("img");
        icon.src = "assests/Icons/" + fileName + ".svg";
        icon.alt = "";
        return icon;
    }

    function setButton(button, text, iconName) {
        button.replaceChildren(
            createIcon(iconName),
            document.createTextNode(text)
        );
    }

    function createMessages(form) {
        const errorBox = createElement("div", "error-box");
        const errorText = document.createElement("span");
        errorBox.append(createIcon("circle-exclamation-point"), errorText);
        errorBox.hidden = true;
        errorBox.setAttribute("role", "alert");

        const successBox = createElement("div", "success-box");
        const successText = document.createElement("span");
        successBox.append(createIcon("circle-check"), successText);
        successBox.hidden = true;
        successBox.setAttribute("role", "status");

        form.prepend(errorBox, successBox);
        return {errorBox, errorText, successBox, successText};
    }

    const vehicleMessages = createMessages(vehicleForm);
    const paymentMessages = createMessages(paymentForm);

    function clearMessages(messages) {
        messages.errorBox.hidden = true;
        messages.successBox.hidden = true;
        messages.errorText.textContent = "";
        messages.successText.textContent = "";
    }

    function showMessage(messages, text, success = false) {
        clearMessages(messages);
        if (success) {
            messages.successText.textContent = text;
            messages.successBox.hidden = false;
            messages.successBox.scrollIntoView({block: "nearest"});
        } else {
            messages.errorText.textContent = text;
            messages.errorBox.hidden = false;
            messages.errorBox.scrollIntoView({block: "nearest"});
        }
    }

    function createSavedCard(iconName, title, description) {
        const card = createElement("div", "saved-card");
        const header = createElement("div", "saved-card-header");
        const iconBox = createElement("div", "saved-icon");
        const info = createElement("div", "saved-info");

        iconBox.appendChild(createIcon(iconName));
        info.append(
            createElement("h4", "", title),
            createElement("p", "", description)
        );
        header.append(iconBox, info);
        card.appendChild(header);
        return card;
    }

    function createDetail(iconName, text) {
        const detail = createElement("div", "detail-item");
        detail.append(
            createIcon(iconName),
            document.createTextNode(text)
        );
        return detail;
    }

    function createActions(editAction, deleteAction) {
        const actions = createElement("div", "saved-actions");

        const editBtn = createElement("button", "saved-edit");
        editBtn.type = "button";
        setButton(editBtn, "Edit", "pencil");
        editBtn.addEventListener("click", editAction);

        const deleteBtn = createElement("button", "saved-delete");
        deleteBtn.type = "button";
        setButton(deleteBtn, "Delete", "trash");
        deleteBtn.addEventListener("click", deleteAction);

        actions.append(editBtn, deleteBtn);
        return actions;
    }

    function confirmDelete(title, description) {
        if (deleteModal.open) return Promise.resolve(false);

        byId("deleteTitle").textContent = title;
        byId("deleteDescription").textContent = description;
        deleteModal.returnValue = "cancel";

        return new Promise(resolve => {
            deleteModal.addEventListener("close", function() {
                resolve(deleteModal.returnValue === "delete");
            }, {once: true});
            deleteModal.showModal();
        });
    }

    function resetVehicleForm() {
        editingIndex = -1;
        vehicleForm.reset();
        setButton(vehicleSubmitBtn, "Add Vehicle", "plus");
        vehicleCancelBtn.hidden = true;
    }

    function resetPaymentForm() {
        editingPaymentIndex = -1;
        paymentForm.reset();
        setButton(paymentSubmitBtn, "Add Payment Method", "plus");
        paymentCancelBtn.hidden = true;
    }

    vehicleCancelBtn.addEventListener("click", function() {
        resetVehicleForm();
        clearMessages(vehicleMessages);
    });

    paymentCancelBtn.addEventListener("click", function() {
        resetPaymentForm();
        clearMessages(paymentMessages);
    });

    function displayVehicles() {
        vehicleList.replaceChildren();

        if (!user.vehicles.length) {
            vehicleList.appendChild(
                createElement("p", "empty-state", "No vehicles added yet.")
            );
            return;
        }

        user.vehicles.forEach(function(vehicle, index) {
            const card = createSavedCard(
                "car-front",
                vehicle.vehicleName,
                "Plate number: " + vehicle.plateNumber
            );

            const details = createElement("div", "saved-details");
            details.append(
                createDetail("plug", vehicle.connectorType),
                createDetail("battery-charging", vehicle.batteryCapacity + " kWh")
            );
            card.appendChild(details);

            card.appendChild(createActions(
                function() {
                    if (editingIndex !== -1) {
                        showMessage(
                            vehicleMessages,
                            "Please save or cancel the current edit first."
                        );
                        return;
                    }

                    clearMessages(vehicleMessages);

                    vehicleNameInput.value = vehicle.vehicleName;
                    plateNumberInput.value = vehicle.plateNumber;
                    connectorTypeInput.value = vehicle.connectorType;
                    batteryCapacityInput.value = vehicle.batteryCapacity;

                    editingIndex = index;

                    setButton(vehicleSubmitBtn, "Save Changes", "check");
                    vehicleCancelBtn.hidden = false;
                    vehicleNameInput.focus();
                },
                async function() {
                    if (editingIndex !== -1) {
                        showMessage(
                            vehicleMessages,
                            "Please save or cancel the current edit before deleting."
                        );
                        return;
                    }

                    if (!await confirmDelete(
                        "Delete vehicle?",
                        "Are you sure you want to delete this vehicle? This action cannot be undone."
                    )) return;

                    user.vehicles.splice(index, 1);
                    saveUsers();
                    displayVehicles();

                    showMessage(
                        vehicleMessages,
                        "Vehicle deleted successfully!",
                        true
                    );
                }
            ));

            vehicleList.appendChild(card);
        });
    }

    vehicleForm.addEventListener("submit", function(event) {
        event.preventDefault();
        clearMessages(vehicleMessages);

        const vehicleName = vehicleNameInput.value.trim();
        const plateNumber = plateNumberInput.value.trim();
        const connectorType = connectorTypeInput.value;
        const batteryCapacity = Number(batteryCapacityInput.value);

        if (!vehicleName || !plateNumber || !connectorType || !batteryCapacityInput.value.trim()) {
            showMessage(vehicleMessages, "Please fill in all fields.");
            return;
        }

        if (vehicleName.length < 2 || vehicleName.length > 30) {
            showMessage(
                vehicleMessages,
                "Vehicle name must be between 2 and 30 characters."
            );
            return;
        }

        // Saudi plate: 1-4 digits followed by 3 letters (English or Arabic)
        const plateRegex = /^[0-9]{1,4}\s?([A-Za-z]\s?){3}$|^[0-9]{1,4}\s?([\u0621-\u064A]\s?){3}$/;

        if (!plateRegex.test(plateNumber)) {
            showMessage(
                vehicleMessages,
                "Plate number must be 1-4 digits followed by 3 letters (e.g. 1234 ABC)."
            );
            return;
        }

        const normalizePlate = plate => plate.replace(/\s/g, "").toUpperCase();

        const plateExists = user.vehicles.some(
            (v, i) => i !== editingIndex &&
                      normalizePlate(v.plateNumber) === normalizePlate(plateNumber)
        );

        if (plateExists) {
            showMessage(vehicleMessages, "This plate number is already added.");
            return;
        }

        if (!Number.isInteger(batteryCapacity) || batteryCapacity < 10 || batteryCapacity > 200) {
            showMessage(
                vehicleMessages,
                "Battery capacity must be a whole number between 10 and 200 kWh."
            );
            return;
        }

        if (!["AC", "DC"].includes(connectorType)) {
            showMessage(
                vehicleMessages,
                "Please select a valid connector type."
            );
            return;
        }

        const vehicle = {
            vehicleName,
            plateNumber,
            connectorType,
            batteryCapacity
        };

        const adding = editingIndex === -1;

        if (adding) user.vehicles.push(vehicle);
        else user.vehicles[editingIndex] = vehicle;

        saveUsers();
        resetVehicleForm();
        displayVehicles();

        showMessage(
            vehicleMessages,
            adding ? "Vehicle added successfully!" : "Vehicle updated successfully!",
            true
        );
    });

    function formatExpiry(date) {
        if (!date || !/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) {
            return "Not specified";
        }

        const [year, month] = date.split("-");
        return month + "/" + year;
    }

    function createPaymentInfo(label, value) {
        const info = createElement("div", "payment-info");
        info.append(
            createElement("p", "", label),
            createElement("strong", "", value)
        );
        return info;
    }

    function displayPaymentMethods() {
        paymentList.replaceChildren();

        if (!user.paymentMethods.length) {
            paymentList.appendChild(
                createElement("p", "empty-state", "No payment methods added yet.")
            );
            return;
        }

        user.paymentMethods.forEach(function(payment, index) {
            const lastFour = String(payment.demoCardNumber || "").slice(-4);

            const card = createSavedCard(
                "credit-card",
                payment.paymentMethod,
                "•••• •••• •••• " + lastFour
            );

            const details = createElement("div", "payment-details");
            details.append(
                createPaymentInfo(
                    "Cardholder Name",
                    payment.cardholderName || "Not specified"
                ),
                createPaymentInfo(
                    "Expiry Date",
                    formatExpiry(payment.expiryDate)
                )
            );

            card.appendChild(details);

            card.appendChild(createActions(
                function() {
                    if (editingPaymentIndex !== -1) {
                        showMessage(
                            paymentMessages,
                            "Please save or cancel the current edit first."
                        );
                        return;
                    }

                    clearMessages(paymentMessages);

                    paymentMethodInput.value = payment.paymentMethod;
                    cardholderNameInput.value = payment.cardholderName || "";
                    cardNumberInput.value = "0000 0000 0000 " + lastFour;

                    const date = formatExpiry(payment.expiryDate);
                    expiryDateInput.value = date === "Not specified" ? "" : date;

                    editingPaymentIndex = index;

                    setButton(paymentSubmitBtn, "Save Changes", "check");
                    paymentCancelBtn.hidden = false;
                    cardholderNameInput.focus();
                },
                async function() {
                    if (editingPaymentIndex !== -1) {
                        showMessage(
                            paymentMessages,
                            "Please save or cancel the current edit before deleting."
                        );
                        return;
                    }

                    if (!await confirmDelete(
                        "Delete payment method?",
                        "Are you sure you want to delete this payment method? This action cannot be undone."
                    )) return;

                    user.paymentMethods.splice(index, 1);
                    saveUsers();
                    displayPaymentMethods();

                    showMessage(
                        paymentMessages,
                        "Payment method deleted successfully!",
                        true
                    );
                }
            ));

            paymentList.appendChild(card);
        });
    }

    function normalizeDigits(value) {
        return value
            .replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
            .replace(/[۰-۹]/g, digit => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
            .replace(/\D/g, "");
    }

    cardNumberInput.addEventListener("input", function() {
        const digits = normalizeDigits(cardNumberInput.value).slice(0, 16);
        cardNumberInput.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    });

    expiryDateInput.addEventListener("input", function() {
        const digits = normalizeDigits(expiryDateInput.value).slice(0, 6);
        expiryDateInput.value = digits.length > 2
            ? digits.slice(0, 2) + "/" + digits.slice(2)
            : digits;
    });

    paymentForm.addEventListener("submit", function(event) {
        event.preventDefault();
        clearMessages(paymentMessages);

        const paymentMethod = paymentMethodInput.value;
        const cardholderName = cardholderNameInput.value.trim();
        const cardNumber = cardNumberInput.value.replace(/\s/g, "");
        const expiryValue = expiryDateInput.value.trim();

        if (!paymentMethod || !cardholderName || !cardNumber || !expiryValue) {
            showMessage(paymentMessages, "Please fill in all fields.");
            return;
        }

        if (!["Mada", "Visa", "Mastercard"].includes(paymentMethod)) {
            showMessage(
                paymentMessages,
                "Please select a valid payment method."
            );
            return;
        }

        if (!/^(?=.{3,50}$)[A-Za-z\u0600-\u06FF]+(?:[\s'-][A-Za-z\u0600-\u06FF]+)*$/.test(cardholderName)) {
            showMessage(
                paymentMessages,
                "Cardholder name must contain letters only (at least 3)."
            );
            return;
        }

        if (!/^000000000000\d{4}$/.test(cardNumber)) {
            showMessage(
                paymentMessages,
                "Use a fictional number such as 0000 0000 0000 1234."
            );
            return;
        }

        if (!/^(0[1-9]|1[0-2])\/\d{4}$/.test(expiryValue)) {
            showMessage(
                paymentMessages,
                "Please enter a valid expiry date in MM/YYYY format."
            );
            return;
        }

        const [month, year] = expiryValue.split("/");
        const expiryDate = year + "-" + month;

        const today = new Date();
        const currentMonth = today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0");

        if (expiryDate < currentMonth) {
            showMessage(paymentMessages, "The card has expired.");
            return;
        }

        if (Number(year) > today.getFullYear() + 10) {
            showMessage(
                paymentMessages,
                "Expiry date cannot be more than 10 years from now."
            );
            return;
        }

        const cardExists = user.paymentMethods.some(
            (p, i) => i !== editingPaymentIndex &&
                      p.paymentMethod === paymentMethod &&
                      p.demoCardNumber === cardNumber.slice(-4)
        );

        if (cardExists) {
            showMessage(paymentMessages, "This card is already saved.");
            return;
        }

        const payment = {
            paymentMethod,
            cardholderName,
            demoCardNumber: cardNumber.slice(-4),
            expiryDate
        };

        const adding = editingPaymentIndex === -1;

        if (adding) user.paymentMethods.push(payment);
        else user.paymentMethods[editingPaymentIndex] = payment;

        saveUsers();
        resetPaymentForm();
        displayPaymentMethods();

        showMessage(
            paymentMessages,
            adding ? "Payment method added successfully!" : "Payment method updated successfully!",
            true
        );
    });

    logoutbtn.addEventListener("click", function() {
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    });

    displayVehicles();
    displayPaymentMethods();
}