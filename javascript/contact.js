document.addEventListener("DOMContentLoaded", () => {
    const contactForm = document.getElementById("contactForm");
    const contactStatus = document.getElementById("contactFormStatus");
    const successModalElement = document.getElementById("contactSuccessModal");
    const successModal = successModalElement ? new bootstrap.Modal(successModalElement) : null;
    const submitButton = contactForm ? contactForm.querySelector('button[type="submit"]') : null;
    let isSubmitting = false;

    const setStatusMessage = (message, type = "error") => {
        if (!contactStatus) {
            return;
        }

        contactStatus.className = "contact-form-status";
        contactStatus.classList.add("show");
        contactStatus.classList.add(type === "success" ? "success" : "error");
        contactStatus.textContent = message;
    };

    if (!contactForm) {
        return;
    }

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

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
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Sending...";
        }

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

            if (successModal) {
                successModal.show();
            }

            setStatusMessage(data.message || "Your message has been sent successfully.", "success");
            contactForm.reset();
        } catch (error) {
            setStatusMessage(error.message || "Unable to send your message right now.");
        } finally {
            isSubmitting = false;
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Send Message";
            }
        }
    });
});
