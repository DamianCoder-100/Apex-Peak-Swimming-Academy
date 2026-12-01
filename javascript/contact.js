document.addEventListener("DOMContentLoaded", () => {
    const contactForm = document.getElementById("contactForm");
    const contactStatus = document.getElementById("contactFormStatus");
    const successModalElement = document.getElementById("contactSuccessModal");
    const successModal = successModalElement ? new bootstrap.Modal(successModalElement) : null;
    const submitButton = contactForm ? contactForm.querySelector('button[type="submit"]') : null;
    const submitButtonLabel = submitButton ? submitButton.querySelector(".contact-submit-label") : null;
    const submitButtonLoading = submitButton ? submitButton.querySelector(".contact-submit-loading") : null;
    let isSubmitting = false;

    const setSubmitButtonLoading = (isLoading) => {
        if (!submitButton) {
            return;
        }

        submitButton.disabled = isLoading;
        if (submitButtonLabel) {
            submitButtonLabel.classList.toggle("d-none", isLoading);
        }
        if (submitButtonLoading) {
            submitButtonLoading.classList.toggle("d-none", !isLoading);
        }
    };

    const setStatusMessage = (message, type = "error") => {
        if (!contactStatus) {
            return;
        }

        contactStatus.className = "contact-form-status";
        contactStatus.classList.add("show");
        contactStatus.classList.add(type === "success" ? "success" : "error");
        contactStatus.textContent = message;
    };

    const clearStatusMessage = () => {
        if (!contactStatus) {
            return;
        }

        contactStatus.className = "contact-form-status";
        contactStatus.textContent = "";
    };

    if (!contactForm) {
        return;
    }

    contactForm.addEventListener("input", clearStatusMessage);
    contactForm.addEventListener("change", clearStatusMessage);

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        clearStatusMessage();

        const requiredFields = [
            "firstName",
            "lastName",
            "email",
            "subject",
            "message"
        ];

        let hasInvalidFields = false;

        requiredFields.forEach((fieldName) => {
            const field = document.getElementById(fieldName);
            if (!field) {
                return;
            }

            const value = field.value.trim();
            if (!value) {
                field.classList.add("is-invalid");
                hasInvalidFields = true;
                return;
            }

            field.classList.remove("is-invalid");
        });

        const emailField = document.getElementById("email");
        if (emailField && emailField.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
            emailField.classList.add("is-invalid");
            hasInvalidFields = true;
        }

        if (hasInvalidFields) {
            setStatusMessage("Please complete all required fields before sending your message.");
            return;
        }

        isSubmitting = true;
        setSubmitButtonLoading(true);

        const formData = new FormData(contactForm);
        const payload = Object.fromEntries(formData.entries());

        try {
            const response = await fetch("http://localhost:5000/api/contact", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json().catch(() => ({
                message: "Unable to process your request."
            }));

            if (!response.ok) {
                throw new Error(data.message || "Unable to send your message right now.");
            }

            setSubmitButtonLoading(false);

            if (successModal) {
                successModal.show();
            }

            contactForm.reset();
        } catch (error) {
            setStatusMessage(error.message || "Unable to send your message right now.");
        } finally {
            isSubmitting = false;
            setSubmitButtonLoading(false);
        }
    });
});
