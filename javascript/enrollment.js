document.addEventListener("DOMContentLoaded", () => {
    const enrollmentForm = document.getElementById("enrollmentForm");
    const enrollmentStatus = document.getElementById("enrollmentFormStatus");
    const successModalElement = document.getElementById("assessmentSuccessModal");
    const successModal = successModalElement
        ? bootstrap.Modal.getOrCreateInstance(successModalElement)
        : null;
    const submitButton = enrollmentForm
        ? enrollmentForm.querySelector('button[type="submit"]')
        : null;
    let isSubmitting = false;

    const setStatusMessage = (message, type) => {
        if (!enrollmentStatus) {
            return;
        }

        enrollmentStatus.className = "enrollment-form-status show";
        enrollmentStatus.classList.add(type);
        enrollmentStatus.textContent = message;
    };

    const clearStatusMessage = () => {
        if (!enrollmentStatus) {
            return;
        }

        enrollmentStatus.className = "enrollment-form-status";
        enrollmentStatus.textContent = "";
    };

    if (!enrollmentForm) {
        return;
    }

    enrollmentForm.addEventListener("input", clearStatusMessage);
    enrollmentForm.addEventListener("change", clearStatusMessage);

    enrollmentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        clearStatusMessage();

        let hasInvalidFields = false;
        enrollmentForm.querySelectorAll("[required]").forEach((field) => {
            const value = field.value.trim();
            const isInvalid = !value || (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));

            field.classList.toggle("is-invalid", isInvalid);
            hasInvalidFields = hasInvalidFields || isInvalid;
        });

        if (hasInvalidFields) {
            setStatusMessage("Please complete all required fields with valid information before requesting an assessment.", "error");
            return;
        }

        isSubmitting = true;
        if (submitButton) {
            submitButton.disabled = true;
        }

        const originalButtonContent = submitButton ? submitButton.innerHTML : "";
        if (submitButton) {
            submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending...';
        }

        try {
            const response = await fetch("http://localhost:5000/api/assessment", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(Object.fromEntries(new FormData(enrollmentForm).entries()))
            });

            const data = await response.json().catch(() => ({
                message: "Unable to process your request."
            }));

            if (!response.ok) {
                throw new Error(data.message || "Unable to send your assessment request right now.");
            }

            if (successModal) {
                successModal.show();
            }
            enrollmentForm.reset();
        } catch (error) {
            setStatusMessage(error.message || "Unable to send your assessment request right now.", "error");
        } finally {
            isSubmitting = false;
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonContent;
            }
        }
    });
});
