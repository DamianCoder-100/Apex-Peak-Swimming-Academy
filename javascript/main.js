/* ==========================================
   APEX PEAK SWIMMING ACADEMY
   MAIN JAVASCRIPT
========================================== */


/* ==========================================
   LOAD HTML COMPONENTS
========================================== */

const isFileProtocol = window.location.protocol === "file:";
const API_BASE_URL = "http://localhost:5000";

async function fetchJson(path, options = {}) {
    if (isFileProtocol) {
        throw new Error("Open this project through a local HTTP server (for example: python -m http.server 8000) because file:// pages cannot load shared components or call the backend reliably.");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            "Accept": "application/json",
            ...(options.headers || {})
        },
        ...options
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(errorText || `Request failed: ${path}`);
    }

    return response;
}

async function loadComponent(elementId, filePath) {
    const container = document.getElementById(elementId);

    if (!container) {
        return;
    }

    const normalizedPath = /^https?:\/\//.test(filePath)
        ? filePath
        : filePath.startsWith("./")
            ? filePath
            : filePath.startsWith("/")
                ? `.${filePath}`
                : `./${filePath}`;

    if (isFileProtocol) {
        console.error("This page must be served over HTTP to load shared HTML components.");
        container.innerHTML = '<div class="alert alert-warning mt-3">Please open this page through a local HTTP server to load the navigation and footer.</div>';
        return;
    }

    try {
        const response = await fetch(normalizedPath, { cache: "no-store" });

        if (!response.ok) {
            throw new Error(`Unable to load component: ${normalizedPath}`);
        }

        const html = await response.text();
        container.innerHTML = html;
    } catch (error) {
        console.error(error);
        container.innerHTML = `
            <div class="alert alert-warning mt-3" role="alert">
                Unable to load the shared component for this page. Please refresh while the site is being served over HTTP.
            </div>
        `;
    }
}


/* ==========================================
   LOAD NAVBAR
========================================== */

async function loadNavbar() {
    await loadComponent("navbar-container", "./components/navbar.html");
}


/* ==========================================
   LOAD FOOTER
========================================== */

async function loadFooter() {
    await loadComponent("footer-container", "./components/footer.html");
}


/* ==========================================
   CURRENT YEAR
========================================== */

function setCurrentYear() {
    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }
}


/* ==========================================
   BACK TO TOP BUTTON
========================================== */

function setupBackToTop() {
    const backToTop = document.getElementById("backToTop");

    if (!backToTop) {
        return;
    }

    window.addEventListener("scroll", () => {
        if (window.scrollY > 400) {
            backToTop.classList.add("show");
        } else {
            backToTop.classList.remove("show");
        }
    });

    backToTop.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


/* ==========================================
   NAVBAR SCROLL EFFECT
========================================== */

function setupNavbarScroll() {
    const navbar = document.querySelector(".site-header .navbar");

    if (!navbar) {
        return;
    }

    window.addEventListener("scroll", () => {
        if (window.scrollY > 50) {
            navbar.classList.add("scrolled");
        } else {
            navbar.classList.remove("scrolled");
        }
    });
}


/* ==========================================
   MOBILE NAVBAR
========================================== */

function setupMobileNavbar() {
    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase() || "index.html";

    const navLinks = document.querySelectorAll(".site-header .nav-link");

    navLinks.forEach((link) => {
        const linkPage = link.getAttribute("href");

        if (!linkPage) {
            return;
        }

        const cleanLinkPage = linkPage
            .split("#")[0]
            .toLowerCase();

        link.classList.remove("active");
        link.removeAttribute("aria-current");

        if (cleanLinkPage === currentPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });
}


/* ==========================================
   FORM VALIDATION & SUBMISSION
========================================== */

function getFieldErrorContainer(field) {
    const group = field.closest(".registration-form-group");

    if (!group) {
        return null;
    }

    let errorContainer = group.querySelector(".field-error-message");

    if (!errorContainer) {
        errorContainer = document.createElement("div");
        errorContainer.className = "field-error-message text-danger small mt-1";
        group.appendChild(errorContainer);
    }

    return errorContainer;
}

function clearFieldError(field) {
    if (!field) {
        return;
    }

    field.classList.remove("is-invalid");

    const errorContainer = getFieldErrorContainer(field);
    if (errorContainer) {
        errorContainer.textContent = "";
    }
}

function clearFormErrors(form) {
    form.querySelectorAll(".is-invalid").forEach((input) => {
        input.classList.remove("is-invalid");
    });

    form.querySelectorAll(".field-error-message").forEach((message) => {
        message.textContent = "";
    });
}

function setFieldError(field, message) {
    if (!field) {
        return;
    }

    field.classList.add("is-invalid");

    const errorContainer = getFieldErrorContainer(field);
    if (errorContainer) {
        errorContainer.textContent = message;
    }
}

function showFormAlert(form, message, type = "success") {
    const existingAlert = form.parentElement.querySelector(".form-status-alert");
    if (existingAlert) {
        existingAlert.remove();
    }

    const alert = document.createElement("div");
    alert.className = `alert form-status-alert ${type === "error" ? "alert-danger" : "alert-success"} mt-3`;
    alert.textContent = message;
    form.parentElement.insertBefore(alert, form.nextSibling);
}

function populateRegistrationFormFromPayload(form, payload) {
    if (!form || !payload) {
        return;
    }

    const setFieldValue = (name, value) => {
        const field = form.elements.namedItem(name);
        if (!field) {
            return;
        }

        if (field instanceof RadioNodeList) {
            const radio = Array.from(field).find((item) => String(item.value) === String(value));
            if (radio) {
                radio.checked = true;
            }
            return;
        }

        if (field.type === "radio") {
            if (String(field.value) === String(value)) {
                field.checked = true;
            }
            return;
        }

        if (field.type === "checkbox") {
            const values = Array.isArray(value) ? value : String(value || "").split(",");
            const normalizedValues = values.map((item) => String(item).trim());
            field.checked = normalizedValues.includes(String(field.value).trim());
            return;
        }

        field.value = value ?? "";
    };

    Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
            return;
        }

        if (key === "available_days" || key === "experience" || key === "medical_conditions" || key === "program_policies") {
            const items = Array.isArray(value) ? value : String(value).split(",");
            items.forEach((item) => {
                const name = String(item).trim();
                const checkbox = form.querySelector(`input[name="${key}"][value="${CSS.escape(name)}"]`);
                if (checkbox) {
                    checkbox.checked = true;
                }
            });
            return;
        }

        const field = form.elements.namedItem(key);
        if (!field) {
            return;
        }

        if (field instanceof RadioNodeList) {
            const selected = Array.from(field).find((item) => String(item.value) === String(value));
            if (selected) {
                selected.checked = true;
            }
            return;
        }

        if (field.type === "radio") {
            field.checked = String(field.value) === String(value);
            return;
        }

        if (field.type === "checkbox") {
            const values = Array.isArray(value) ? value : String(value || "").split(",");
            field.checked = values.some((item) => String(item).trim() === String(field.value).trim());
            return;
        }

        if (field.type === "file") {
            return;
        }

        field.value = value;
    });
}

function getRegistrationSuccessModalInstance(modal) {
    if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
        return bootstrap.Modal.getOrCreateInstance(modal, { backdrop: "static", keyboard: false });
    }

    return {
        show() {
            modal.classList.add("registration-success-modal-fallback", "show");
            modal.removeAttribute("aria-hidden");
            modal.setAttribute("aria-modal", "true");
            document.body.classList.add("registration-success-modal-open");
        },
        hide() {
            modal.classList.remove("registration-success-modal-fallback", "show");
            modal.setAttribute("aria-hidden", "true");
            modal.removeAttribute("aria-modal");
            document.body.classList.remove("registration-success-modal-open");
            modal.dispatchEvent(new Event("hidden.bs.modal"));
        }
    };
}

function showRegistrationSuccessModal(referenceNumber) {
    const modal = document.getElementById("registrationSuccessModal");

    if (!modal) {
        throw new Error("The registration success modal is unavailable.");
    }

    const referenceNumberElement = modal.querySelector("#registrationReferenceNumber");
    if (!referenceNumberElement) {
        throw new Error("The registration reference number display is unavailable.");
    }

    referenceNumberElement.textContent = referenceNumber;
    getRegistrationSuccessModalInstance(modal).show();
}

function setupRegistrationSuccessActions(form) {
    const modal = document.getElementById("registrationSuccessModal");
    if (!modal || modal.dataset.actionsAttached === "true") {
        return;
    }

    const modalInstance = getRegistrationSuccessModalInstance(modal);
    const editButton = modal.querySelector('[data-action="registration-edit"]');
    const printButton = modal.querySelector('[data-action="registration-print"]');
    const okButton = modal.querySelector('[data-action="registration-ok"]');

    modal.dataset.actionsAttached = "true";
    editButton?.addEventListener("click", () => {
        delete form.dataset.registrationSubmissionKey;
        modalInstance.hide();
    });

    printButton?.addEventListener("click", () => {
        window.print();
    });

    okButton?.addEventListener("click", () => {
        modal.addEventListener("hidden.bs.modal", () => {
            form.reset();
            clearFormErrors(form);
            delete form.dataset.registrationSubmissionKey;
            form.parentElement.querySelector(".form-status-alert")?.remove();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }, { once: true });
        modalInstance.hide();
    });
}

function createRegistrationSubmissionKey() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    const values = new Uint32Array(4);
    window.crypto.getRandomValues(values);
    return Array.from(values, (value) => value.toString(16).padStart(8, "0")).join("");
}

function validateRegistrationForm(form) {
    const errors = {};
    const fields = Array.from(form.elements).filter((element) => {
        return element.name && !element.disabled;
    });

    fields.forEach((field) => {
        if (field.type === "radio") {
            const radioGroup = form.querySelectorAll(`input[name="${field.name}"]`);
            const isRequired = field.hasAttribute("required");

            if (isRequired && !Array.from(radioGroup).some((radio) => radio.checked)) {
                errors[field.name] = "This field is required.";
                setFieldError(field, errors[field.name]);
            }

            return;
        }

        if (field.type === "checkbox" && field.hasAttribute("required")) {
            const checkboxGroup = form.querySelectorAll(`input[name="${field.name}"]`);
            const hasSelection = Array.from(checkboxGroup).some((checkbox) => checkbox.checked);

            if (!hasSelection) {
                errors[field.name] = "This field is required.";
                setFieldError(field, errors[field.name]);
            }

            return;
        }

        if (field.hasAttribute("required") && field.value.trim() === "") {
            errors[field.name] = "This field is required.";
            setFieldError(field, errors[field.name]);
        }

        if (field.name.toLowerCase().includes("email") || field.type === "email") {
            const value = field.value.trim();
            if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                errors[field.name] = "Please enter a valid email address.";
                setFieldError(field, errors[field.name]);
            }
        }

        if (field.name.toLowerCase().includes("password") && field.value.trim().length > 0 && field.value.trim().length < 8) {
            errors[field.name] = "Password must be at least 8 characters long.";
            setFieldError(field, errors[field.name]);
        }
    });

    return errors;
}

async function submitRegistrationForm(event) {
    event.preventDefault();

    const form = event.currentTarget;
    if (form.dataset.registrationSubmitting === "true") {
        return;
    }

    const validationErrors = validateRegistrationForm(form);

    if (Object.keys(validationErrors).length > 0) {
        showFormAlert(form, "Please correct the highlighted fields before submitting your registration.", "error");
        return;
    }

    clearFormErrors(form);
    const existingAlert = form.parentElement.querySelector(".form-status-alert");
    existingAlert?.remove();

    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonContent = submitButton?.innerHTML;

    form.dataset.registrationSubmissionKey ||= createRegistrationSubmissionKey();
    form.dataset.registrationSubmitting = "true";
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Submitting...';
    }

    try {
        const formData = new FormData(form);
        const dobValue = formData.get("dob");
        if (dobValue && !formData.has("date_of_birth")) {
            formData.append("date_of_birth", String(dobValue));
        }

        const response = await fetchJson("/api/registrations", {
            method: "POST",
            headers: {
                "Idempotency-Key": form.dataset.registrationSubmissionKey
            },
            body: formData
        });
        const result = await response.json();
        if (typeof result.reference_number !== "string" || !result.reference_number.trim()) {
            throw new Error("Your registration was saved, but no reference number was returned. Please contact the academy.");
        }

        showRegistrationSuccessModal(result.reference_number.trim());
    } catch (error) {
        console.error(error);
        let message = error.message || "There was a problem saving your registration. Please try again.";
        try {
            const responseData = JSON.parse(message);
            message = responseData.message || message;
        } catch {
            // Keep the original error message when it is not a JSON response.
        }

        showFormAlert(form, message, "error");
    } finally {
        delete form.dataset.registrationSubmitting;
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonContent;
        }
    }
}

function syncDashboardFilterState() {
    if (!window.__apexDashboardFilterState) {
        window.__apexDashboardFilterState = {
            search: "",
            status: "all",
            participantType: "all"
        };
    }

    const searchInput = document.getElementById("registrationSearchInput");
    const statusFilter = document.getElementById("registrationStatusFilter");
    const participantTypeFilter = document.getElementById("registrationParticipantTypeFilter");

    if (searchInput) {
        window.__apexDashboardFilterState.search = searchInput.value;
    }

    if (statusFilter) {
        window.__apexDashboardFilterState.status = statusFilter.value;
    }

    if (participantTypeFilter) {
        window.__apexDashboardFilterState.participantType = participantTypeFilter.value;
    }
}

function restoreDashboardFilterState() {
    const searchInput = document.getElementById("registrationSearchInput");
    const statusFilter = document.getElementById("registrationStatusFilter");
    const participantTypeFilter = document.getElementById("registrationParticipantTypeFilter");

    if (!window.__apexDashboardFilterState) {
        window.__apexDashboardFilterState = {
            search: "",
            status: "all",
            participantType: "all"
        };
    }

    if (searchInput) {
        searchInput.value = window.__apexDashboardFilterState.search;
    }

    if (statusFilter) {
        statusFilter.value = window.__apexDashboardFilterState.status;
    }

    if (participantTypeFilter) {
        participantTypeFilter.value = window.__apexDashboardFilterState.participantType;
    }
}

async function fetchRegistrations() {
    const useDemoSession = localStorage.getItem("apexPeakAdminSession") === "true";

    const response = await fetchJson("/api/registrations", {
        credentials: "include",
        headers: {
            "X-Admin-Demo": useDemoSession ? "true" : "false"
        }
    });

    if (!response.ok) {
        throw new Error("Unable to load registrations.");
    }

    return response.json();
}

function renderAdminDashboard(registrations) {
    syncDashboardFilterState();

    const tableBody = document.getElementById("adminRegistrationTableBody");
    const total = document.getElementById("totalRegistrations");
    const approved = document.getElementById("approvedRegistrations");
    const pending = document.getElementById("pendingRegistrations");
    const searchInput = document.getElementById("registrationSearchInput");
    const statusFilter = document.getElementById("registrationStatusFilter");
    const participantTypeFilter = document.getElementById("registrationParticipantTypeFilter");

    if (!tableBody) {
        return;
    }

    const sortedRegistrations = [...registrations].sort((a, b) => {
        const timeA = Date.parse(a.created_at || 0);
        const timeB = Date.parse(b.created_at || 0);
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
    });

    const searchTerm = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const selectedStatus = statusFilter ? statusFilter.value : "all";
    const selectedParticipantType = participantTypeFilter ? participantTypeFilter.value : "all";

    const filteredRegistrations = sortedRegistrations.filter((entry) => {
        const fullName = (entry.full_name || "").toLowerCase();
        const email = (entry.email || "").toLowerCase();
        const status = (entry.status || "pending").toLowerCase();
        const participantType = String(entry.participant_type || "").trim().toLowerCase();
        const normalizedParticipantType = participantType === "child" || participantType === "children" ? "children" : participantType === "adult" || participantType === "adults" ? "adults" : "unknown";

        const matchesSearch = !searchTerm || fullName.includes(searchTerm) || email.includes(searchTerm);
        const matchesStatus = selectedStatus === "all" || status === selectedStatus;
        const matchesParticipantType = selectedParticipantType === "all" || normalizedParticipantType === selectedParticipantType;

        return matchesSearch && matchesStatus && matchesParticipantType;
    });

    const totalCount = sortedRegistrations.length;
    const approvedCount = sortedRegistrations.filter((entry) => (entry.status || "pending").toLowerCase() === "approved").length;
    const pendingCount = sortedRegistrations.filter((entry) => (entry.status || "pending").toLowerCase() === "pending").length;

    if (total) total.textContent = String(totalCount);
    if (approved) approved.textContent = String(approvedCount);
    if (pending) pending.textContent = String(pendingCount);

    if (!filteredRegistrations.length) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted py-4">
                    No registrations match the current filters.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = filteredRegistrations
        .map((entry, index) => {
            const status = (entry.status || "pending").toLowerCase();
            const badgeClass = status === "approved" ? "approved" : status === "rejected" ? "rejected" : "pending";

            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>
                        <strong>${entry.full_name || "Unnamed participant"}</strong><br>
                        <small class="text-muted">${entry.parent_name || "No guardian provided"}</small>
                    </td>
                    <td>${entry.email || "—"}</td>
                    <td>${entry.participant_type || "—"}</td>
                    <td>${entry.age || "—"}</td>
                    <td>
                        <span class="status-badge ${badgeClass}">${status}</span>
                    </td>
                    <td>
                        <div class="status-actions">
                            <button
                                type="button"
                                class="btn btn-sm btn-success status-action"
                                data-id="${entry.id}"
                                data-status="approved"
                                ${status === "approved" ? "disabled" : ""}
                            >
                                Approve
                            </button>
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger status-action"
                                data-id="${entry.id}"
                                data-status="rejected"
                                ${status === "rejected" ? "disabled" : ""}
                            >
                                Reject
                            </button>
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-dark delete-registration-button"
                                data-id="${entry.id}"
                                data-action="delete"
                            >
                                Delete
                            </button>
                            <button
                                type="button"
                                class="btn btn-link btn-sm detail-link"
                                data-id="${entry.id}"
                                data-action="detail"
                            >
                                View
                            </button>
                        </div>
                    </td>
                    <td>${entry.created_at ? new Date(entry.created_at).toLocaleDateString() : "—"}</td>
                </tr>
            `;
        })
        .join("");

    document.querySelectorAll(".status-action").forEach((button) => {
        button.addEventListener("click", async () => {
            const id = button.dataset.id;
            const nextStatus = button.dataset.status;

            try {
                syncDashboardFilterState();
                const useDemoSession = localStorage.getItem("apexPeakAdminSession") === "true";

                const response = await fetchJson(`/api/registrations/${id}/status`, {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Admin-Demo": useDemoSession ? "true" : "false"
                    },
                    body: JSON.stringify({ status: nextStatus })
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(data.message || "Unable to update registration status.");
                }

                const refreshed = await fetchRegistrations();
                restoreDashboardFilterState();
                renderAdminDashboard(refreshed);
            } catch (error) {
                console.error(error);
                alert(error.message || "Unable to update status.");
            }
        });
    });

    let registrationToDeleteId = null;
    const deleteRegistrationModal = document.getElementById("deleteRegistrationModal");
    const confirmDeleteRegistrationButton = document.getElementById("confirmDeleteRegistrationButton");

    document.querySelectorAll(".delete-registration-button").forEach((button) => {
        button.addEventListener("click", () => {
            registrationToDeleteId = button.dataset.id;
            const modal = new bootstrap.Modal(deleteRegistrationModal);
            modal.show();
        });
    });

    if (confirmDeleteRegistrationButton) {
        confirmDeleteRegistrationButton.addEventListener("click", async () => {
            if (!registrationToDeleteId) {
                return;
            }

            const isLocalDemoSession = localStorage.getItem("apexPeakAdminSession") === "true";

            try {
                const searchInput = document.getElementById("registrationSearchInput");
                const statusFilter = document.getElementById("registrationStatusFilter");
                const participantTypeFilter = document.getElementById("registrationParticipantTypeFilter");
                const selectedSearch = searchInput ? searchInput.value : "";
                const selectedStatus = statusFilter ? statusFilter.value : "all";
                const selectedParticipantType = participantTypeFilter ? participantTypeFilter.value : "all";

                const sessionResponse = await fetchJson("/api/admin/session", {
                    credentials: "include"
                });

                const sessionData = await sessionResponse.json().catch(() => ({}));

                if (!sessionResponse.ok || !sessionData.authenticated) {
                    if (!isLocalDemoSession) {
                        localStorage.removeItem("apexPeakAdminSession");
                        localStorage.removeItem("apexPeakAdminEmail");
                        window.location.href = "Admin-Login.html";
                        return;
                    }
                }

                const response = await fetchJson(`/api/registrations/${registrationToDeleteId}`, {
                    method: "DELETE",
                    credentials: "include",
                    headers: {
                        "X-Admin-Demo": isLocalDemoSession ? "true" : "false"
                    }
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(data.message || "Unable to delete registration.");
                }

                const refreshed = await fetchRegistrations();

                if (searchInput) searchInput.value = selectedSearch;
                if (statusFilter) statusFilter.value = selectedStatus;
                if (participantTypeFilter) participantTypeFilter.value = selectedParticipantType;

                renderAdminDashboard(refreshed);

                const deleteToast = document.getElementById("adminDeleteToast");
                const deleteToastBody = document.getElementById("adminDeleteToastBody");
                if (deleteToast && deleteToastBody) {
                    deleteToastBody.textContent = data.message || "Registration deleted successfully.";
                    const toast = bootstrap.Toast.getOrCreateInstance(deleteToast);
                    toast.show();
                } else {
                    alert(data.message || "Registration deleted successfully.");
                }

                const modal = bootstrap.Modal.getInstance(deleteRegistrationModal);
                if (modal) {
                    modal.hide();
                }

                registrationToDeleteId = null;
            } catch (error) {
                console.error(error);
                alert(error.message || "Your admin session has expired. Please log in again.");
                localStorage.removeItem("apexPeakAdminSession");
                localStorage.removeItem("apexPeakAdminEmail");
                window.location.href = "Admin-Login.html";
            }
        });
    }

    function populateReadOnlyRegistrationForm(form, entry) {
        const setValue = (name, value) => {
            if (!name) {
                return;
            }

            const field = form.querySelector(`[name="${name}"]`);
            if (!field) {
                return;
            }

            if (field.type === "radio") {
                field.checked = String(field.value) === String(value ?? "");
                return;
            }

            if (field.type === "checkbox") {
                const values = Array.isArray(value) ? value : String(value || "").split(",");
                const normalized = values.map((item) => String(item).trim());
                field.checked = normalized.includes(String(field.value).trim());
                return;
            }

            field.value = value ?? "";
        };

        const setMultiValue = (name, value) => {
            const values = Array.isArray(value) ? value : String(value || "").split(",");
            values.forEach((item) => {
                const field = form.querySelector(`[name="${name}"][value="${String(item).trim()}"]`);
                if (field) {
                    field.checked = true;
                }
            });
        };

        const textFields = [
            "full_name",
            "date_of_birth",
            "age",
            "gender",
            "home_address",
            "school",
            "parent_name",
            "relationship",
            "phone",
            "email",
            "emergency_name",
            "emergency_relationship",
            "emergency_phone",
            "experience_other",
            "medical_other",
            "medical_details",
            "current_medications",
            "physician",
            "physician_phone",
            "health_declaration",
            "health_declaration_doc",
            "photo_consent",
            "emergency_medical_consent",
            "acknowledgement_risk",
            "liability_waiver",
            "declaration_agree",
            "parent_signature",
            "today_date",
            "swimmer_photo"
        ];

        textFields.forEach((name) => {
            if (entry[name] !== undefined) {
                setValue(name, entry[name]);
            }
        });

        [
            { name: "participant_type", value: entry.participant_type },
            { name: "gender", value: entry.gender }
        ].forEach(({ name, value }) => {
            if (value !== undefined && value !== null && value !== "") {
                setValue(name, value);
            }
        });

        [
            { name: "available_days", value: entry.available_days },
            { name: "experience", value: entry.experience },
            { name: "medical_conditions", value: entry.medical_conditions },
            { name: "program_policies", value: entry.program_policies }
        ].forEach(({ name, value }) => {
            if (value) {
                setMultiValue(name, value);
            }
        });

        const allInputs = form.querySelectorAll("input, textarea, select");
        allInputs.forEach((input) => {
            input.disabled = true;
            input.setAttribute("readonly", "readonly");
        });
    }

    function showRegistrationViewer(entry) {
        const dashboard = document.querySelector(".admin-dashboard-page");
        const topNav = document.getElementById("navbar-container");
        const siteFooter = document.getElementById("footer-container");

        if (dashboard) {
            dashboard.style.display = "none";
        }

        if (topNav) {
            topNav.style.display = "none";
        }

        if (siteFooter) {
            siteFooter.style.display = "none";
        }

        const existingViewer = document.getElementById("registrationViewerPage");
        if (existingViewer) {
            existingViewer.remove();
        }

        const viewer = document.createElement("div");
        viewer.id = "registrationViewerPage";
        const swimmerPhotoPath = typeof entry.swimmer_photo === "string" ? entry.swimmer_photo : "";
        const healthDeclarationPath = typeof entry.health_declaration_doc === "string" ? entry.health_declaration_doc : "";
        const healthDeclarationExtension = healthDeclarationPath ? healthDeclarationPath.split(".").pop().toLowerCase() : "";
        const isHealthDeclarationPdf = healthDeclarationExtension === "pdf";
        const isHealthDeclarationImage = ["jpg", "jpeg", "png"].includes(healthDeclarationExtension);
        const healthDeclarationUrl = healthDeclarationPath ? `http://localhost:5000${healthDeclarationPath}` : "";
        viewer.innerHTML = `
            <div class="registration-section" style="padding: 40px 0 80px; background: #f5f9fc; min-height: 100vh;">
                <div class="container">
                    <div class="registration-form-container" style="max-width: 980px; margin: 0 auto;">
                        <div class="registration-form-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                            <div>
                                <h2>Apex Peak Swimming Registration Form</h2>
                                <p>Submitted registration details for ${entry.full_name || "Participant"}.</p>
                            </div>
                            <div class="d-flex gap-2">
                                <button type="button" class="btn btn-outline-secondary" id="closeRegistrationViewerButton">
                                    <i class="bi bi-arrow-left me-2"></i>
                                    Back to Dashboard
                                </button>
                                <button type="button" class="btn btn-primary" id="printRegistrationViewerButton">
                                    <i class="bi bi-printer me-2"></i>
                                    Print
                                </button>
                            </div>
                        </div>

                        <form id="viewRegistrationForm" novalidate>
                            <div class="registration-section-title"><span>01</span><div><h3>Swimmer/Participant Information</h3><p>Information about the person being registered.</p></div></div>
                            <div class="registration-form-group">
                                <label>Which participant/swimmer is being registered for this program?</label>
                                <div class="registration-options">
                                    <label class="registration-option"><input type="radio" name="participant_type" value="Adult"> <span>An Adult</span></label>
                                    <label class="registration-option"><input type="radio" name="participant_type" value="Child"> <span>A Child</span></label>
                                </div>
                            </div>
                            ${swimmerPhotoPath ? `
                                <div class="registration-form-group">
                                    <label>Swimmer Photograph</label>
                                    <div class="mt-2">
                                        <img src="http://localhost:5000${swimmerPhotoPath}" alt="Swimmer Photograph" style="max-width: 220px; max-height: 220px; object-fit: cover; border-radius: 12px; border: 1px solid #dfeaf2; background: #fff;">
                                    </div>
                                </div>
                            ` : ""}
                            <div class="registration-form-group"><label for="full_name">Swimmer Full Name (First and Last)</label><input type="text" id="full_name" name="full_name" class="form-control registration-input"></div>
                            <div class="row">
                                <div class="col-md-6"><div class="registration-form-group"><label for="date_of_birth">Date of Birth</label><input type="date" id="date_of_birth" name="date_of_birth" class="form-control registration-input"></div></div>
                                <div class="col-md-6"><div class="registration-form-group"><label for="age">Age</label><input type="number" id="age" name="age" class="form-control registration-input" min="0" max="120"></div></div>
                            </div>
                            <div class="registration-form-group">
                                <label>Gender</label>
                                <div class="registration-options">
                                    <label class="registration-option"><input type="radio" name="gender" value="Male"> <span>Male</span></label>
                                    <label class="registration-option"><input type="radio" name="gender" value="Female"> <span>Female</span></label>
                                    <label class="registration-option"><input type="radio" name="gender" value="Prefer not to say"> <span>Prefer not to say</span></label>
                                </div>
                            </div>
                            <div class="registration-form-group"><label for="home_address">Home Address</label><textarea id="home_address" name="home_address" class="form-control registration-textarea" rows="3"></textarea></div>
                            <div class="registration-form-group"><label for="school">School</label><input type="text" id="school" name="school" class="form-control registration-input"></div>

                            <div class="registration-section-title"><span>02</span><div><h3>Parent / Guardian Information</h3><p>Contact information for the parent or guardian.</p></div></div>
                            <div class="registration-form-group"><label for="parent_name">Parent/Guardian Name</label><input type="text" id="parent_name" name="parent_name" class="form-control registration-input"></div>
                            <div class="registration-form-group"><label for="relationship">Relationship to Participant</label><input type="text" id="relationship" name="relationship" class="form-control registration-input"></div>
                            <div class="row">
                                <div class="col-md-6"><div class="registration-form-group"><label for="phone">Telephone Number</label><input type="tel" id="phone" name="phone" class="form-control registration-input"></div></div>
                                <div class="col-md-6"><div class="registration-form-group"><label for="email">Email Address</label><input type="email" id="email" name="email" class="form-control registration-input"></div></div>
                            </div>
                            <div class="registration-form-group">
                                <label>Which day(s) are you available for swim?</label>
                                <div class="registration-checkbox-grid">
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Mon"> <span>Monday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Tues"> <span>Tuesday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Wed"> <span>Wednesday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Thur"> <span>Thursday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Fri"> <span>Friday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Sat"> <span>Saturday</span></label>
                                    <label class="registration-option"><input type="checkbox" name="available_days" value="Sun"> <span>Sunday</span></label>
                                </div>
                            </div>

                            <div class="registration-section-title"><span>03</span><div><h3>Emergency Contact Information</h3><p>Primary emergency contact information.</p></div></div>
                            <div class="registration-form-group"><label for="emergency_name">Name (First and Last)</label><input type="text" id="emergency_name" name="emergency_name" class="form-control registration-input"></div>
                            <div class="registration-form-group"><label for="emergency_relationship">Relationship to Participant</label><input type="text" id="emergency_relationship" name="emergency_relationship" class="form-control registration-input"></div>
                            <div class="registration-form-group"><label for="emergency_phone">Telephone Number</label><input type="tel" id="emergency_phone" name="emergency_phone" class="form-control registration-input"></div>

                            <div class="registration-section-title"><span>04</span><div><h3>Swimmer Experience</h3><p>Tell us about the swimmer's current swimming ability.</p></div></div>
                            <div class="registration-form-group">
                                <label>Swimmer Experience</label>
                                <div class="registration-options">
                                    <label class="registration-option"><input type="checkbox" name="experience" value="Beginner"> <span>Beginner</span></label>
                                    <label class="registration-option"><input type="checkbox" name="experience" value="Intermediate"> <span>Intermediate</span></label>
                                    <label class="registration-option"><input type="checkbox" name="experience" value="Advance"> <span>Advanced</span></label>
                                    <label class="registration-option"><input type="checkbox" name="experience" value="Can Float Independently"> <span>Can Float Independently</span></label>
                                    <div class="registration-other-option"><label class="registration-option"><input type="checkbox" name="experience_other_check" value="Other"> <span>Other:</span></label><input type="text" name="experience_other" class="form-control registration-input" placeholder="Please specify"></div>
                                </div>
                            </div>

                            <div class="registration-section-title"><span>05</span><div><h3>Medical Information</h3><p>Please check any conditions that apply.</p></div></div>
                            <div class="registration-form-group">
                                <label>Medical Information</label>
                                <div class="registration-options">
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Asthma"> <span>Asthma</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Allergies"> <span>Allergies</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Seizure Disorder/Epilepsy"> <span>Seizure Disorder/Epilepsy</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Ear Infection"> <span>Ear Infection</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Autism Spectrum Disorder (ASD)"> <span>Autism Spectrum Disorder (ASD)</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="ADD/ADHD"> <span>ADD/ADHD</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Chronic Illness"> <span>Chronic Illness</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Prescription Medication"> <span>Prescription Medication</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="EpiPen Required"> <span>EpiPen Required</span></label>
                                    <label class="registration-option"><input type="checkbox" name="medical_conditions" value="Special Needs"> <span>Special Needs</span></label>
                                    <div class="registration-other-option"><label class="registration-option"><input type="checkbox" name="medical_other_check" value="Other"> <span>Other:</span></label><input type="text" name="medical_other" class="form-control registration-input" placeholder="Please specify"></div>
                                </div>
                            </div>
                            <div class="registration-form-group"><label for="medical_details">Please provide details for any chosen above (if any)</label><textarea id="medical_details" name="medical_details" class="form-control registration-textarea" rows="4"></textarea></div>
                            <div class="registration-form-group"><label for="current_medications">Current Medications</label><input type="text" id="current_medications" name="current_medications" class="form-control registration-input"></div>
                            <div class="registration-form-group"><label for="physician">Primary Physician</label><input type="text" id="physician" name="physician" class="form-control registration-input"></div>
                            <div class="registration-form-group"><label for="physician_phone">Physician Contact Number</label><input type="tel" id="physician_phone" name="physician_phone" class="form-control registration-input"></div>

                            <div class="registration-section-title"><span>06</span><div><h3>Consents & Declarations</h3><p>Please review each declaration carefully.</p></div></div>
                            <div class="registration-form-group"><label>Health Declaration</label><p class="registration-help">I confirm that the participant:</p><div class="registration-options"><label class="registration-option"><input type="radio" name="health_declaration" value="Is physically fit to participate"> <span>Is physically fit to participate</span></label><label class="registration-option"><input type="radio" name="health_declaration" value="Has no contagious illness"> <span>Has no contagious illness</span></label><label class="registration-option"><input type="radio" name="health_declaration" value="Has not been advised by a physician to avoid swimming activities"> <span>Has not been advised by a physician to avoid swimming activities</span></label><label class="registration-option"><input type="radio" name="health_declaration" value="Option 4"> <span>Option 4</span></label></div></div>
                            <div class="registration-form-group">
                                <label>Health Declaration</label>
                                ${healthDeclarationPath ? `
                                    <div class="mt-2">
                                        ${isHealthDeclarationImage ? `<img src="${healthDeclarationUrl}" alt="Health Declaration" style="max-width: 100%; max-height: 420px; border-radius: 12px; border: 1px solid #dfeaf2; background: #fff;">` : ""}
                                        ${isHealthDeclarationPdf ? `<iframe src="${healthDeclarationUrl}" title="Health Declaration" style="width: 100%; min-height: 620px; border: 1px solid #dfeaf2; border-radius: 12px; background: #fff;"></iframe>` : ""}
                                        ${!isHealthDeclarationImage && !isHealthDeclarationPdf ? `<a href="${healthDeclarationUrl}" target="_blank" rel="noopener" class="btn btn-outline-primary mt-2">View Health Declaration</a>` : `<a href="${healthDeclarationUrl}" target="_blank" rel="noopener" class="btn btn-outline-primary mt-2">View Health Declaration</a>`}
                                    </div>
                                ` : `<div class="text-muted mt-2">No Health Declaration uploaded.</div>`}
                            </div>
                            <div class="registration-form-group"><label>Photo and Media Consent</label><p class="registration-help">I grant permission for photographs and/or videos to be used for:</p><div class="registration-options"><label class="registration-option"><input type="radio" name="photo_consent" value="Website"> <span>Website</span></label><label class="registration-option"><input type="radio" name="photo_consent" value="Social Media"> <span>Social Media</span></label><label class="registration-option"><input type="radio" name="photo_consent" value="Promotional Material"> <span>Promotional Material</span></label><label class="registration-option"><input type="radio" name="photo_consent" value="I Do Not Consent"> <span>I Do Not Consent</span></label></div></div>
                            <div class="registration-form-group"><label for="emergency_medical_consent">Emergency Medical Consent</label><p class="registration-help">In the event of an emergency, I authorize Apex Peak Swimming Program to obtain necessary medical treatment for the participant if I cannot be contacted.</p><input type="text" id="emergency_medical_consent" name="emergency_medical_consent" class="form-control registration-input" placeholder="Signature"></div>
                            <div class="registration-form-group"><label for="acknowledgement_risk">Acknowledgement of Risk</label><p class="registration-help">I understand that swimming activities involve inherent risks.</p><input type="text" id="acknowledgement_risk" name="acknowledgement_risk" class="form-control registration-input" placeholder="Signature & Initials"></div>
                            <div class="registration-form-group"><label for="liability_waiver">Liability Waiver</label><p class="registration-help">I release Apex Peak Swimming Program, its instructors, employees, and representatives from liability for injuries or damages arising from participation.</p><input type="text" id="liability_waiver" name="liability_waiver" class="form-control registration-input" placeholder="Signature"></div>
                            <div class="registration-form-group"><label>Program Policies</label><div class="registration-options"><label class="registration-option"><input type="checkbox" name="program_policies" value="Missed Lessons are non-refundable"> <span>Missed lessons are non-refundable</span></label><label class="registration-option"><input type="checkbox" name="program_policies" value="Participants must follow all pool rules"> <span>Participants must follow all pool rules</span></label><label class="registration-option"><input type="checkbox" name="program_policies" value="Disruptive or unsafe behavior may result in removal from the program"> <span>Disruptive or unsafe behavior may result in removal from the program</span></label><label class="registration-option"><input type="checkbox" name="program_policies" value="Lessons may be rescheduled due to weather or pool closures"> <span>Lessons may be rescheduled due to weather or pool closures</span></label></div></div>
                            <div class="registration-form-group"><label for="declaration_agree">Parent / Guardian Declaration</label><p class="registration-help">I certify that the information provided is accurate and complete.</p><input type="text" id="declaration_agree" name="declaration_agree" class="form-control registration-input" placeholder="Your Answer"></div>
                            <div class="registration-form-group"><label for="parent_signature">Parent / Guardian Signature</label><input type="text" id="parent_signature" name="parent_signature" class="form-control registration-input" placeholder="Signature"></div>
                            <div class="registration-form-group"><label for="today_date">Today's Date</label><input type="date" id="today_date" name="today_date" class="form-control registration-input"></div>
                        </form>
                    </div>
                </div>
            </div>
            <button type="button" class="registration-scroll-top-button" id="scrollToTopRegistrationButton" aria-label="Scroll to top">
                <i class="bi bi-arrow-up"></i>
                <span>Top</span>
            </button>
        `;

        document.body.appendChild(viewer);

        const form = document.getElementById("viewRegistrationForm");
        if (form) {
            populateReadOnlyRegistrationForm(form, entry);
        }

        const scrollTopButton = document.getElementById("scrollToTopRegistrationButton");
        const toggleRegistrationScrollButton = () => {
            if (!scrollTopButton) return;
            scrollTopButton.classList.toggle("is-visible", window.scrollY > 260);
        };

        if (scrollTopButton) {
            toggleRegistrationScrollButton();
            window.addEventListener("scroll", toggleRegistrationScrollButton, { passive: true });

            scrollTopButton.addEventListener("click", () => {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            });
        }

        const closeButton = document.getElementById("closeRegistrationViewerButton");
        if (closeButton) {
            closeButton.addEventListener("click", async () => {
                const dashboard = document.querySelector(".admin-dashboard-page");
                if (dashboard) {
                    dashboard.style.display = "";
                }

                const topNav = document.getElementById("navbar-container");
                const siteFooter = document.getElementById("footer-container");

                if (topNav) {
                    topNav.style.display = "";
                }

                if (siteFooter) {
                    siteFooter.style.display = "";
                }

                restoreDashboardFilterState();
                const refreshed = await fetchRegistrations();
                renderAdminDashboard(refreshed);

                if (scrollTopButton) {
                    window.removeEventListener("scroll", toggleRegistrationScrollButton);
                }

                viewer.remove();
            });
        }

        const printButton = document.getElementById("printRegistrationViewerButton");
        if (printButton) {
            printButton.addEventListener("click", () => {
                window.print();
            });
        }
    }

    document.querySelectorAll(".detail-link").forEach((button) => {
        button.addEventListener("click", () => {
            const id = Number(button.dataset.id);
            const entry = registrations.find((item) => Number(item.id) === id);

            if (!entry) {
                return;
            }

            showRegistrationViewer(entry);
        });
    });
}

async function loadAdminDashboard() {
    const hasLocalSession = localStorage.getItem("apexPeakAdminSession") === "true";

    try {
        const sessionResponse = await fetchJson("/api/admin/session", {
            credentials: "include"
        });

        const sessionData = await sessionResponse.json().catch(() => ({}));

        if (!sessionResponse.ok || !sessionData.authenticated) {
            if (!hasLocalSession) {
                window.location.href = "Admin-Login.html";
                return;
            }
        }
    } catch (error) {
        console.error(error);
        if (!hasLocalSession) {
            window.location.href = "Admin-Login.html";
            return;
        }
    }

    const refreshButton = document.getElementById("refreshRegistrationsButton");
    const logoutButton = document.getElementById("adminLogoutButton");
    const searchInput = document.getElementById("registrationSearchInput");
    const statusFilter = document.getElementById("registrationStatusFilter");
    const participantTypeFilter = document.getElementById("registrationParticipantTypeFilter");
    const clearFiltersButton = document.getElementById("clearFiltersButton");

    const loadDashboardData = async () => {
        try {
            syncDashboardFilterState();
            const registrations = await fetchRegistrations();
            restoreDashboardFilterState();
            renderAdminDashboard(registrations);
        } catch (error) {
            console.error(error);
            const tableBody = document.getElementById("adminRegistrationTableBody");
            if (tableBody) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="8" class="text-center text-danger py-4">
                            Unable to load registrations right now.
                        </td>
                    </tr>
                `;
            }
        }
    };

    if (refreshButton) {
        refreshButton.addEventListener("click", loadDashboardData);
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {
            try {
                await fetchJson("/api/admin/logout", {
                    method: "POST",
                    credentials: "include"
                });
            } catch (error) {
                console.error(error);
            }

            localStorage.removeItem("apexPeakAdminSession");
            localStorage.removeItem("apexPeakAdminEmail");
            window.location.href = "Admin-Login.html";
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", async () => {
            syncDashboardFilterState();
            const registrations = await fetchRegistrations();
            restoreDashboardFilterState();
            renderAdminDashboard(registrations);
        });
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", async () => {
            syncDashboardFilterState();
            const registrations = await fetchRegistrations();
            restoreDashboardFilterState();
            renderAdminDashboard(registrations);
        });
    }

    if (participantTypeFilter) {
        participantTypeFilter.addEventListener("change", async () => {
            syncDashboardFilterState();
            const registrations = await fetchRegistrations();
            restoreDashboardFilterState();
            renderAdminDashboard(registrations);
        });
    }

    if (clearFiltersButton) {
        clearFiltersButton.addEventListener("click", async () => {
            if (searchInput) searchInput.value = "";
            if (statusFilter) statusFilter.value = "all";
            if (participantTypeFilter) participantTypeFilter.value = "all";
            const registrations = await fetchRegistrations();
            renderAdminDashboard(registrations);
        });
    }

    loadDashboardData();
}

/* ==========================================
   INITIALIZE WEBSITE
========================================== */


async function initializeWebsite() {
    // Attach the registration handler immediately.
    const registrationForm = document.getElementById("registrationForm");

    if (registrationForm) {
        registrationForm.noValidate = true;

        if (registrationForm.dataset.registrationSubmitHandlerAttached !== "true") {
            registrationForm.dataset.registrationSubmitHandlerAttached = "true";
            registrationForm.addEventListener("submit", submitRegistrationForm);
        }

        setupRegistrationSuccessActions(registrationForm);
    }

    const printBlankFormButton = document.getElementById("printRegistrationBlankButton");
    if (printBlankFormButton) {
        printBlankFormButton.addEventListener("click", () => {
            window.print();
        });
    }

    // Load shared components after the form handler is attached.
    await loadNavbar();
    await loadFooter();

    setCurrentYear();
    setupBackToTop();
    setupNavbarScroll();
    setupMobileNavbar();

    if (document.getElementById("adminRegistrationTableBody")) {
        loadAdminDashboard();
    }
}



/* ==========================================
   START WEBSITE
========================================== */

function startWebsite() {
    initializeWebsite();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWebsite, { once: true });
} else {
    startWebsite();
}

console.log("Main.js loaded successfully");
