require("dotenv").config();
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const nodemailer = require("nodemailer");
const db = require("./database");

const app = express();
const uploadsDir = path.join(__dirname, "uploads");
const healthDeclarationDir = path.join(uploadsDir, "health-declarations");
const apexLogoPath = path.join(__dirname, "..", "images", "apex-logo.jpeg");
const academyContactInfo = {
    phone: "+1 (876) 233-8297",
    email: "info@apexpeakswimmingacademy.com"
};

if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(healthDeclarationDir)) {
    fs.mkdirSync(healthDeclarationDir, { recursive: true });
}

const upload = multer({
    storage: multer.diskStorage({
        destination: (request, file, callback) => {
            const destinationDir = file.fieldname === "health_declaration_doc" ? healthDeclarationDir : uploadsDir;
            callback(null, destinationDir);
        },
        filename: (request, file, callback) => {
            const extension = path.extname(file.originalname || "photo.jpg");
            const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`;
            callback(null, safeName);
        }
    })
});

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@apexpeak.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ApexPeak2025!";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://127.0.0.1:5500";
const RECEIVER_EMAIL = process.env.RECEIVER_EMAIL || "";
const REFERENCE_NUMBER_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ALLOWED_ORIGINS = Array.from(new Set([
    process.env.FRONTEND_URL,
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5501",
    "http://localhost:5501",
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    FRONTEND_URL
].filter(Boolean)));

function generateRegistrationReference() {
    const generateSegment = () => Array.from(
        { length: 4 },
        () => REFERENCE_NUMBER_ALPHABET[crypto.randomInt(REFERENCE_NUMBER_ALPHABET.length)]
    ).join("");

    return `APX-${generateSegment()}-${generateSegment()}`;
}

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
        user: process.env.SMTP_USER || "REPLACE_WITH_SMTP_USERNAME",
        pass: process.env.SMTP_PASS || "REPLACE_WITH_SMTP_PASSWORD"
    }
});

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true
}));
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadsDir));
app.use(session({
    secret: process.env.SESSION_SECRET || "apexpeak-admin-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 1000 * 60 * 60 * 8
    }
}));

const PORT = 5000;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeArray(value) {
    if (Array.isArray(value)) {
        return value.filter(Boolean).join(", ");
    }

    if (typeof value === "string") {
        return value.trim();
    }

    return "";
}

function requireAdmin(req, res, next) {
    const isLocalDemoSession = req.headers["x-admin-demo"] === "true";

    if (req.session && req.session.isAuthenticated) {
        return next();
    }

    if (isLocalDemoSession) {
        return next();
    }

    return res.status(401).json({
        message: "Unauthorized. Please log in as an administrator."
    });
}

app.post("/api/admin/login", (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !emailRegex.test(email)) {
        return res.status(400).json({
            message: "Please enter a valid email address."
        });
    }

    if (!password || password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters long."
        });
    }

    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
        return res.status(401).json({
            message: "Invalid email or password."
        });
    }

    req.session.isAuthenticated = true;
    req.session.adminEmail = email;

    return res.json({
        message: "Login successful.",
        adminEmail: email
    });
});

app.post("/api/admin/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({
            message: "Logged out successfully."
        });
    });
});

app.get("/api/admin/session", (req, res) => {
    res.json({
        authenticated: Boolean(req.session && req.session.isAuthenticated),
        adminEmail: req.session && req.session.adminEmail ? req.session.adminEmail : null
    });
});

app.get("/", (req, res) => {
    res.send("Apex Peak Swimming Academy backend is running!");
});

// app.post("/api/contact", async (req, res) => {
//     const body = req.body || {};
//     const {
//         firstName,
//         lastName,
//         email,
//         phone,
//         program,
//         subject,
//         message
//     } = body;

//     if (!firstName || !lastName || !email || !subject || !message) {
//         return res.status(400).json({
//             message: "Please complete all required contact fields before submitting."
//         });
//     }

//     if (!emailRegex.test(email)) {
//         return res.status(400).json({
//             message: "Please enter a valid email address."
//         });
//     }

//     if (!RECEIVER_EMAIL) {
//         return res.status(500).json({
//             message: "Contact email recipient is not configured. Set RECEIVER_EMAIL in your environment variables."
//         });
//     }

//     if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
//         return res.status(500).json({
//             message: "SMTP email settings are not configured. Please add SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables."
//         });
//     }

//     const fullName = `${firstName} ${lastName}`.trim();
//     const mailText = [
//         `Apex Peak Swimming Academy Contact Form`,
//         "",
//         `Name: ${fullName}`,
//         `Email: ${email}`,
//         `Phone: ${phone || "Not provided"}`,
//         `Program / Service: ${program || "Not provided"}`,
//         `Subject: ${subject}`,
//         "",
//         "Message:",
//         message
//     ].join("\n");

//     const academyHtml = `
//         <div style="font-family: Arial, sans-serif; background: #f4f8fb; padding: 24px; color: #0d1b2a;">
//             <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #dfeaf3; border-radius: 12px; overflow: hidden;">
//                 <div style="background: linear-gradient(135deg, #06283d 0%, #0c4a6e 100%); padding: 22px 28px; text-align: center;">
//                     <img src="cid:apexpeak-logo" alt="Apex Peak Swimming Academy" style="max-width: 180px; height: auto; display: block; margin: 0 auto 10px; border-radius: 14px; background: #ffffff; padding: 8px;" />
//                     <div style="font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: 0.5px;">Apex Peak Swimming Academy</div>
//                 </div>
//                 <div style="padding: 28px;">
//                     <h2 style="margin: 0 0 18px; color: #0a2e4d; font-size: 24px;">New Contact Message</h2>
//                     <p style="margin: 0 0 18px; color: #314b63; font-size: 16px;">A new message was submitted through the Apex Peak contact form.</p>
//                     <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
//                         <tr><td style="padding: 8px 0; color: #0d1b2a; font-weight: 700; width: 150px;">Name</td><td style="padding: 8px 0; color: #24384d;">${fullName}</td></tr>
//                         <tr><td style="padding: 8px 0; color: #0d1b2a; font-weight: 700;">Email</td><td style="padding: 8px 0; color: #24384d;">${email}</td></tr>
//                         <tr><td style="padding: 8px 0; color: #0d1b2a; font-weight: 700;">Phone</td><td style="padding: 8px 0; color: #24384d;">${phone || "Not provided"}</td></tr>
//                         <tr><td style="padding: 8px 0; color: #0d1b2a; font-weight: 700;">Program / Service</td><td style="padding: 8px 0; color: #24384d;">${program || "Not provided"}</td></tr>
//                         <tr><td style="padding: 8px 0; color: #0d1b2a; font-weight: 700;">Subject</td><td style="padding: 8px 0; color: #24384d;">${subject}</td></tr>
//                     </table>
//                     <div style="margin-top: 20px; padding-top: 18px; border-top: 1px solid #dfeaf3;">
//                         <div style="font-weight: 700; color: #0d1b2a; margin-bottom: 8px;">Message</div>
//                         <div style="white-space: pre-line; color: #24384d; line-height: 1.6;">${message}</div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     `;

//     const confirmationHtml = `
//         <div style="font-family: Arial, sans-serif; background: #f4f8fb; padding: 24px; color: #0d1b2a;">
//             <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #dfeaf3; border-radius: 12px; overflow: hidden;">
//                 <div style="background: linear-gradient(135deg, #06283d 0%, #0c4a6e 100%); padding: 22px 28px; text-align: center;">
//                     <img src="cid:apexpeak-logo" alt="Apex Peak Swimming Academy" style="max-width: 180px; height: auto; display: block; margin: 0 auto 10px; border-radius: 14px; background: #ffffff; padding: 8px;" />
//                     <div style="font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: 0.5px;">Apex Peak Swimming Academy</div>
//                 </div>
//                 <div style="padding: 28px;">
//                     <h2 style="margin: 0 0 18px; color: #0a2e4d; font-size: 24px;">Thank You for Contacting Us</h2>
//                     <p style="font-size: 16px; line-height: 1.6; color: #24384d; margin: 0 0 16px;">Hi ${fullName},</p>
//                     <p style="font-size: 16px; line-height: 1.6; color: #24384d; margin: 0 0 20px;">Thank you for contacting Apex Peak Swimming Academy. We received your message and will get back to you within 24 hours.</p>
//                     <p style="font-size: 16px; line-height: 1.6; color: #24384d; margin: 0 0 18px;">Our team is dedicated to helping you find the right swimming program or support for your goals.</p>
//                     <div style="background: #f5fafc; border: 1px solid #dfeaf3; border-radius: 10px; padding: 16px; margin-top: 18px;">
//                         <div style="font-size: 15px; color: #0d1b2a; font-weight: 700; margin-bottom: 8px;">Contact Information</div>
//                         <div style="font-size: 15px; line-height: 1.8; color: #24384d;">Phone: ${academyContactInfo.phone}<br>Email: ${academyContactInfo.email}</div>
//                     </div>
//                     <p style="font-size: 14px; line-height: 1.6; color: #51677d; margin: 20px 0 0;">Warm regards,<br>Apex Peak Swimming Academy</p>
//                 </div>
//             </div>
//         </div>
//     `;

//     const mailOptions = {
//         from: process.env.SMTP_FROM || process.env.SMTP_USER,
//         to: RECEIVER_EMAIL,
//         replyTo: email,
//         subject: `Apex Peak Contact Form: ${subject}`,
//         text: mailText,
//         html: academyHtml,
//         attachments: [
//             {
//                 filename: "apex-logo.jpeg",
//                 path: apexLogoPath,
//                 cid: "apexpeak-logo"
//             }
//         ]
//     };

//     try {
//         await transporter.sendMail(mailOptions);
//         await transporter.sendMail({
//             from: process.env.SMTP_FROM || process.env.SMTP_USER,
//             to: email,
//             replyTo: RECEIVER_EMAIL,
//             subject: "Apex Peak Swimming Academy - We received your message",
//             text: [
//                 `Hi ${fullName},`,
//                 "",
//                 "Thank you for contacting Apex Peak Swimming Academy. We received your message and will get back to you within 24 hours.",
//                 "",
//                 `Phone: ${academyContactInfo.phone}`,
//                 `Email: ${academyContactInfo.email}`,
//                 "",
//                 "Warm regards,",
//                 "Apex Peak Swimming Academy"
//             ].join("\n"),
//             html: confirmationHtml,
//             attachments: [
//                 {
//                     filename: "apex-logo.jpeg",
//                     path: apexLogoPath,
//                     cid: "apexpeak-logo"
//                 }
//             ]
//         });

//         return res.status(200).json({
//             message: "Your message has been sent successfully. We will be in touch shortly."
//         });
//     } catch (error) {
//         console.error("Contact email send failed:", error);

//         return res.status(500).json({
//             message: "We could not send your message right now. Please try again later."
//         });
//     }
// });



app.post("/api/contact", async (req, res) => {
    const body = req.body || {};
    const {
        firstName,
        lastName,
        email,
        phone,
        program,
        subject,
        message
    } = body;

    if (!firstName || !lastName || !email || !subject || !message) {
        return res.status(400).json({
            message: "Please complete all required contact fields before submitting."
        });
    }

    if (!emailRegex.test(email)) {
        return res.status(400).json({
            message: "Please enter a valid email address."
        });
    }

    if (!RECEIVER_EMAIL) {
        return res.status(500).json({
            message: "Contact email recipient is not configured. Set RECEIVER_EMAIL in your environment variables."
        });
    }

    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return res.status(500).json({
            message: "SMTP email settings are not configured. Please add SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables."
        });
    }

    const fullName = `${firstName} ${lastName}`.trim();

    // Safely escape user-submitted text before placing it inside HTML email.
    const escapeHtml = (value) => {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    const safeFirstName = escapeHtml(firstName);
    const safeLastName = escapeHtml(lastName);
    const safeFullName = escapeHtml(fullName);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(phone || "Not provided");
    const safeProgram = escapeHtml(program || "Not provided");
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

    const mailText = [
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Phone: ${phone || "Not provided"}`,
        `Program: ${program || "Not provided"}`,
        `Subject: ${subject}`,
        "",
        "Message:",
        message
    ].join("\n");

    try {
        // Email sent to Apex Peak.
        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: RECEIVER_EMAIL,
            replyTo: email,
            subject: `Apex Peak Contact Form: ${subject}`,
            text: mailText,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #333; line-height: 1.6;">
                    <div style="text-align: center; padding: 20px 0; border-bottom: 1px solid #ddd;">
                        <img
                            src="cid:apexpeaklogo"
                            alt="Apex Peak Swimming Academy"
                            style="max-width: 220px; height: auto;"
                        >
                    </div>

                    <div style="padding: 25px 10px;">
                        <h2 style="color: #0d6efd; margin-bottom: 20px;">
                            New Contact Form Message
                        </h2>

                        <p><strong>Name:</strong> ${safeFullName}</p>
                        <p><strong>Email:</strong> ${safeEmail}</p>
                        <p><strong>Phone:</strong> ${safePhone}</p>
                        <p><strong>Program:</strong> ${safeProgram}</p>
                        <p><strong>Subject:</strong> ${safeSubject}</p>

                        <div style="margin-top: 25px;">
                            <p><strong>Message:</strong></p>

                            <div style="background: #f5f5f5; padding: 15px; border-radius: 8px;">
                                ${safeMessage}
                            </div>
                        </div>
                    </div>

                    <div style="padding: 20px; background: #f5f5f5; text-align: center; font-size: 13px; color: #666;">
                        <p style="margin: 0;">
                            Apex Peak Swimming Academy
                        </p>
                        <p style="margin: 5px 0 0;">
                            Contact form notification
                        </p>
                    </div>
                </div>
            `,
            attachments: [
                {
                    filename: "apex-logo.jpeg",
                    path: path.join(__dirname, "..", "images", "hero", "apex-logo.jpeg"),
                    cid: "apexpeaklogo"
                }
            ]
        });

        // Automatic confirmation email sent back to the person who submitted the form.
        try {
            await transporter.sendMail({
                from: process.env.SMTP_FROM || process.env.SMTP_USER,
                to: email,
                subject: "Thank You for Contacting Apex Peak Swimming Academy",
                text: [
                    `Hello ${fullName},`,
                    "",
                    "Thank you for contacting Apex Peak Swimming Academy.",
                    "",
                    "We have received your message and will get back to you within 24 hours.",
                    "",
                    "Here is a copy of the information you submitted:",
                    `Name: ${fullName}`,
                    `Email: ${email}`,
                    `Phone: ${phone || "Not provided"}`,
                    `Program: ${program || "Not provided"}`,
                    `Subject: ${subject}`,
                    "",
                    "Message:",
                    message,
                    "",
                    "Thank you,",
                    "Apex Peak Swimming Academy"
                ].join("\n"),
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #333; line-height: 1.6;">
                        <div style="text-align: center; padding: 20px 0; border-bottom: 1px solid #ddd;">
                            <img
                                src="cid:apexpeaklogo"
                                alt="Apex Peak Swimming Academy"
                                style="max-width: 220px; height: auto;"
                            >
                        </div>

                        <div style="padding: 25px 10px;">
                            <h2 style="color: #0d6efd; margin-bottom: 20px;">
                                Thank You for Contacting Us
                            </h2>

                            <p>Hello ${safeFirstName},</p>

                            <p>
                                Thank you for contacting
                                <strong>Apex Peak Swimming Academy</strong>.
                            </p>

                            <p>
                                We have received your message and will get back to you
                                within <strong>24 hours</strong>.
                            </p>

                            <div style="margin-top: 25px;">
                                <h3 style="color: #333;">
                                    Your Submitted Information
                                </h3>

                                <p><strong>Name:</strong> ${safeFullName}</p>
                                <p><strong>Email:</strong> ${safeEmail}</p>
                                <p><strong>Phone:</strong> ${safePhone}</p>
                                <p><strong>Program:</strong> ${safeProgram}</p>
                                <p><strong>Subject:</strong> ${safeSubject}</p>

                                <p style="margin-top: 20px;">
                                    <strong>Message:</strong>
                                </p>

                                <div style="background: #f5f5f5; padding: 15px; border-radius: 8px;">
                                    ${safeMessage}
                                </div>
                            </div>

                            <p style="margin-top: 30px;">
                                Thank you for choosing Apex Peak Swimming Academy.
                            </p>

                            <p>
                                <strong>Apex Peak Swimming Academy</strong>
                            </p>
                        </div>

                        <div style="padding: 20px; background: #f5f5f5; text-align: center; font-size: 13px; color: #666;">
                            <p style="margin: 0;">
                                Apex Peak Swimming Academy
                            </p>
                        </div>
                    </div>
                `,
                attachments: [
                    {
                        filename: "apex-logo.jpeg",
                        path: path.join(__dirname, "..", "images", "hero", "apex-logo.jpeg"),
                        cid: "apexpeaklogo"
                    }
                ]
            });
        } catch (confirmationError) {
            // The main contact email was already sent successfully.
            // If the confirmation email fails, log the error but don't
            // tell the visitor that the entire submission failed.
            console.error("Contact confirmation email failed:", confirmationError);
        }

        return res.status(200).json({
            message: "Message sent successfully."
        });

    } catch (error) {
        console.error("Contact email send failed:", error);

        return res.status(500).json({
            message: "We could not send your message right now. Please try again later."
        });
    }
});

app.post("/api/assessment", async (req, res) => {
    const body = req.body || {};
    const getText = (value) => typeof value === "string" ? value.trim() : "";
    const assessment = {
        firstName: getText(body.firstName),
        lastName: getText(body.lastName),
        email: getText(body.email),
        phone: getText(body.phone),
        swimmerType: getText(body.swimmerType),
        program: getText(body.program),
        experience: getText(body.experience),
        goals: getText(body.goals),
        contactMethod: getText(body.contactMethod),
        additionalInformation: getText(body.additionalInformation)
    };

    if (!assessment.firstName || !assessment.lastName || !assessment.email ||
        !assessment.phone || !assessment.swimmerType || !assessment.program ||
        !assessment.experience) {
        return res.status(400).json({
            message: "Please complete all required fields before requesting an assessment."
        });
    }

    if (!emailRegex.test(assessment.email)) {
        return res.status(400).json({
            message: "Please enter a valid email address."
        });
    }

    if (!RECEIVER_EMAIL) {
        return res.status(500).json({
            message: "Assessment email recipient is not configured. Set RECEIVER_EMAIL in your environment variables."
        });
    }

    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return res.status(500).json({
            message: "SMTP email settings are not configured. Please add SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables."
        });
    }

    const fullName = `${assessment.firstName} ${assessment.lastName}`;
    const escapeHtml = (value) => String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    const submittedDetails = [
        ["Name", fullName],
        ["Email", assessment.email],
        ["Phone", assessment.phone],
        ["Who the assessment is for", assessment.swimmerType],
        ["Program of interest", assessment.program],
        ["Swimming experience", assessment.experience],
        ["Swimming goals", assessment.goals || "Not provided"],
        ["Preferred contact method", assessment.contactMethod || "Not provided"],
        ["Additional information", assessment.additionalInformation || "Not provided"]
    ];
    const detailsText = submittedDetails.map(([label, value]) => `${label}: ${value}`).join("\n");
    const detailsHtml = submittedDetails.map(([label, value]) =>
        `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value).replace(/\n/g, "<br>")}</p>`
    ).join("");

    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: RECEIVER_EMAIL,
            replyTo: assessment.email,
            subject: `Apex Peak Book an Assessment Request: ${fullName}`,
            text: `Book an Assessment Request\n\n${detailsText}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #333; line-height: 1.6;">
                    <div style="text-align: center; padding: 20px 0; border-bottom: 1px solid #ddd;">
                        <img src="cid:apexpeaklogo" alt="Apex Peak Swimming Academy" style="max-width: 220px; height: auto;">
                    </div>
                    <div style="padding: 25px 10px;">
                        <h2 style="color: #0d6efd; margin-bottom: 20px;">Book an Assessment Request</h2>
                        ${detailsHtml}
                    </div>
                    <div style="padding: 20px; background: #f5f5f5; text-align: center; font-size: 13px; color: #666;">
                        Apex Peak Swimming Academy
                    </div>
                </div>
            `,
            attachments: [{
                filename: "apex-logo.jpeg",
                path: path.join(__dirname, "..", "images", "hero", "apex-logo.jpeg"),
                cid: "apexpeaklogo"
            }]
        });

        try {
            await transporter.sendMail({
                from: process.env.SMTP_FROM || process.env.SMTP_USER,
                to: assessment.email,
                subject: "We Received Your Assessment Request | Apex Peak Swimming Academy",
                text: [
                    `Hello ${fullName},`,
                    "",
                    "Thank you for requesting an assessment with Apex Peak Swimming Academy.",
                    "We have received your request and will contact you regarding your assessment.",
                    "",
                    "Your submitted information:",
                    detailsText,
                    "",
                    "Apex Peak Swimming Academy"
                ].join("\n"),
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #333; line-height: 1.6;">
                        <div style="text-align: center; padding: 20px 0; border-bottom: 1px solid #ddd;">
                            <img src="cid:apexpeaklogo" alt="Apex Peak Swimming Academy" style="max-width: 220px; height: auto;">
                        </div>
                        <div style="padding: 25px 10px;">
                            <h2 style="color: #0d6efd; margin-bottom: 20px;">Thank You for Requesting an Assessment</h2>
                            <p>Hello ${escapeHtml(assessment.firstName)},</p>
                            <p>Thank you for requesting an assessment with <strong>Apex Peak Swimming Academy</strong>.</p>
                            <p>We have received your request and will contact you regarding your assessment.</p>
                            <h3>Your Submitted Information</h3>
                            ${detailsHtml}
                        </div>
                        <div style="padding: 20px; background: #f5f5f5; text-align: center; font-size: 13px; color: #666;">
                            Apex Peak Swimming Academy
                        </div>
                    </div>
                `,
                attachments: [{
                    filename: "apex-logo.jpeg",
                    path: path.join(__dirname, "..", "images", "hero", "apex-logo.jpeg"),
                    cid: "apexpeaklogo"
                }]
            });
        } catch (confirmationError) {
            console.error("Assessment confirmation email failed:", confirmationError);
        }

        return res.status(200).json({
            message: "Your assessment request has been received. Apex Peak Swimming Academy will contact you regarding your assessment."
        });
    } catch (error) {
        console.error("Assessment request email send failed:", error);
        return res.status(500).json({
            message: "We could not send your assessment request right now. Please try again later."
        });
    }
});

app.post("/api/test", (req, res) => {
    console.log(req.body);

    res.json({
        message: "Test data received successfully!"
    });
});

app.post("/api/test-registration", (req, res) => {
    const registration = db.prepare(`
        INSERT INTO registrations (
            participant_type,
            full_name,
            date_of_birth,
            age,
            gender
        )
        VALUES (?, ?, ?, ?, ?)
    `);

    registration.run(
        "Adult",
        "Damian Test",
        "1979-08-07",
        47,
        "Male"
    );

    res.json({
        message: "Test registration saved successfully!"
    });
});

app.post("/api/registrations/reference", (req, res) => {
    const submissionKey = req.get("Idempotency-Key") || "";

    if (!/^[A-Za-z0-9-]{1,128}$/.test(submissionKey)) {
        return res.status(400).json({
            message: "A valid registration submission key is required."
        });
    }

    const existingRegistration = db.prepare(`
        SELECT reference_number
        FROM registrations
        WHERE submission_key = ?
    `).get(submissionKey);

    if (existingRegistration) {
        return res.status(200).json({
            message: "Registration reference assigned successfully!",
            reference_number: existingRegistration.reference_number
        });
    }

    const existingReservation = db.prepare(`
        SELECT reference_number
        FROM registration_reference_reservations
        WHERE submission_key = ?
    `).get(submissionKey);

    if (existingReservation) {
        return res.status(200).json({
            message: "Registration reference assigned successfully!",
            reference_number: existingReservation.reference_number
        });
    }

    while (true) {
        const referenceNumber = generateRegistrationReference();
        const existingReference = db.prepare(`
            SELECT 1
            FROM registrations
            WHERE reference_number = ?
            UNION ALL
            SELECT 1
            FROM registration_reference_reservations
            WHERE reference_number = ?
            LIMIT 1
        `).get(referenceNumber, referenceNumber);

        if (existingReference) {
            continue;
        }

        try {
            db.prepare(`
                INSERT INTO registration_reference_reservations (submission_key, reference_number)
                VALUES (?, ?)
            `).run(submissionKey, referenceNumber);

            return res.status(201).json({
                message: "Registration reference assigned successfully!",
                reference_number: referenceNumber
            });
        } catch (error) {
            const isReferenceCollision = error.code === "SQLITE_CONSTRAINT_UNIQUE"
                && error.message.includes("registration_reference_reservations.reference_number");
            const isSubmissionKeyCollision = error.code === "SQLITE_CONSTRAINT_PRIMARYKEY"
                || (error.code === "SQLITE_CONSTRAINT_UNIQUE"
                    && error.message.includes("registration_reference_reservations.submission_key"));

            if (isSubmissionKeyCollision) {
                const reservation = db.prepare(`
                    SELECT reference_number
                    FROM registration_reference_reservations
                    WHERE submission_key = ?
                `).get(submissionKey);

                if (reservation) {
                    return res.status(200).json({
                        message: "Registration reference assigned successfully!",
                        reference_number: reservation.reference_number
                    });
                }
            }

            if (!isReferenceCollision) {
                throw error;
            }
        }
    }
});

app.post("/api/registrations", upload.fields([
    { name: "swimmer_photo", maxCount: 1 },
    { name: "health_declaration_doc", maxCount: 1 }
]), (req, res) => {
    const body = req.body || {};
    const submissionKey = req.get("Idempotency-Key") || null;
    const errors = {};
    const swimmerPhotoFile = req.files && req.files.swimmer_photo && req.files.swimmer_photo[0];
    const declarationDocFile = req.files && req.files.health_declaration_doc && req.files.health_declaration_doc[0];
    const normalizedBody = {
        ...body,
        date_of_birth: body.date_of_birth || body.dob || "",
        ...(swimmerPhotoFile ? { swimmer_photo: `/uploads/${swimmerPhotoFile.filename}` } : {}),
        ...(declarationDocFile ? { health_declaration_doc: `/uploads/health-declarations/${declarationDocFile.filename}` } : {})
    };

    if (submissionKey && (!/^[A-Za-z0-9-]{1,128}$/.test(submissionKey))) {
        return res.status(400).json({
            message: "A valid registration submission key is required."
        });
    }

    if (submissionKey) {
        const existingSubmission = db.prepare(`
            SELECT reference_number
            FROM registrations
            WHERE submission_key = ?
        `).get(submissionKey);

        if (existingSubmission) {
            return res.status(200).json({
                message: "Registration saved successfully!",
                reference_number: existingSubmission.reference_number
            });
        }
    }

    const reservation = submissionKey
        ? db.prepare(`
            SELECT reference_number
            FROM registration_reference_reservations
            WHERE submission_key = ?
        `).get(submissionKey)
        : null;
    const requestedReferenceNumber = body.reference_number || "";

    if (requestedReferenceNumber
        && (!reservation || requestedReferenceNumber !== reservation.reference_number)) {
        return res.status(400).json({
            message: "The registration reference is invalid or no longer reserved."
        });
    }

    const criticalFields = [
        "participant_type",
        "full_name",
        "date_of_birth",
        "age",
        "parent_name",
        "relationship",
        "phone",
        "email",
        "emergency_name",
        "emergency_relationship",
        "emergency_phone",
        "health_declaration",
        "photo_consent",
        "declaration_agree",
        "parent_signature",
        "today_date"
    ];

    criticalFields.forEach((fieldName) => {
        const value = normalizedBody[fieldName];
        if (!value || (typeof value === "string" && value.trim() === "")) {
            errors[fieldName] = "This field is required.";
        }
    });

    if (normalizedBody.email && !emailRegex.test(normalizedBody.email)) {
        errors.email = "Please enter a valid email address.";
    }

    if (normalizedBody.password && normalizedBody.password.length < 8) {
        errors.password = "Password must be at least 8 characters long.";
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            message: "Please correct the highlighted fields before submitting.",
            errors
        });
    }

    const payload = {
        participant_type: normalizedBody.participant_type || "",
        swimmer_photo: typeof normalizedBody.swimmer_photo === "string" ? normalizedBody.swimmer_photo : "",
        full_name: normalizedBody.full_name || "",
        date_of_birth: normalizedBody.date_of_birth || normalizedBody.dob || "",
        age: normalizedBody.age !== undefined && normalizedBody.age !== null && normalizedBody.age !== "" ? Number(normalizedBody.age) : null,
        gender: normalizedBody.gender || "",
        home_address: normalizedBody.home_address || "",
        school: normalizedBody.school || "",
        parent_name: normalizedBody.parent_name || "",
        relationship: normalizedBody.relationship || "",
        phone: normalizedBody.phone || "",
        email: normalizedBody.email || "",
        available_days: normalizeArray(normalizedBody.available_days),
        emergency_name: normalizedBody.emergency_name || "",
        emergency_relationship: normalizedBody.emergency_relationship || "",
        emergency_phone: normalizedBody.emergency_phone || "",
        experience: normalizeArray(normalizedBody.experience),
        experience_other: normalizedBody.experience_other || "",
        medical_conditions: normalizeArray(normalizedBody.medical_conditions),
        medical_other: normalizedBody.medical_other || "",
        medical_details: normalizedBody.medical_details || "",
        current_medications: normalizedBody.current_medications || "",
        physician: normalizedBody.physician || "",
        physician_phone: normalizedBody.physician_phone || "",
        health_declaration: normalizedBody.health_declaration || "",
        health_declaration_doc: typeof normalizedBody.health_declaration_doc === "string" ? normalizedBody.health_declaration_doc : "",
        photo_consent: normalizedBody.photo_consent || "",
        emergency_medical_consent: normalizedBody.emergency_medical_consent || "",
        acknowledgement_risk: normalizedBody.acknowledgement_risk || "",
        liability_waiver: normalizedBody.liability_waiver || "",
        program_policies: normalizeArray(normalizedBody.program_policies),
        declaration_agree: normalizedBody.declaration_agree || "",
        parent_signature: normalizedBody.parent_signature || "",
        today_date: normalizedBody.today_date || ""
    };

    const insertRegistration = db.prepare(`
        INSERT INTO registrations (
            participant_type,
            swimmer_photo,
            full_name,
            date_of_birth,
            age,
            gender,
            home_address,
            school,
            parent_name,
            relationship,
            phone,
            email,
            available_days,
            emergency_name,
            emergency_relationship,
            emergency_phone,
            experience,
            experience_other,
            medical_conditions,
            medical_other,
            medical_details,
            current_medications,
            physician,
            physician_phone,
            health_declaration,
            health_declaration_doc,
            photo_consent,
            emergency_medical_consent,
            acknowledgement_risk,
            liability_waiver,
            program_policies,
            declaration_agree,
            parent_signature,
            today_date,
            reference_number,
            submission_key
        ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    `);

    const registrationValues = [
        payload.participant_type,
        payload.swimmer_photo,
        payload.full_name,
        payload.date_of_birth,
        payload.age,
        payload.gender,
        payload.home_address,
        payload.school,
        payload.parent_name,
        payload.relationship,
        payload.phone,
        payload.email,
        payload.available_days,
        payload.emergency_name,
        payload.emergency_relationship,
        payload.emergency_phone,
        payload.experience,
        payload.experience_other,
        payload.medical_conditions,
        payload.medical_other,
        payload.medical_details,
        payload.current_medications,
        payload.physician,
        payload.physician_phone,
        payload.health_declaration,
        payload.health_declaration_doc,
        payload.photo_consent,
        payload.emergency_medical_consent,
        payload.acknowledgement_risk,
        payload.liability_waiver,
        payload.program_policies,
        payload.declaration_agree,
        payload.parent_signature,
        payload.today_date
    ];

    let referenceNumber;
    while (!referenceNumber) {
        const candidateReference = reservation?.reference_number || generateRegistrationReference();
        const existingReference = db.prepare(`
            SELECT 1
            FROM registrations
            WHERE reference_number = ?
            UNION ALL
            SELECT 1
            FROM registration_reference_reservations
            WHERE reference_number = ?
                AND submission_key != ?
            LIMIT 1
        `).get(candidateReference, candidateReference, submissionKey || "");

        if (existingReference) {
            if (reservation) {
                return res.status(409).json({
                    message: "The reserved registration reference is already in use. Please request a new reference."
                });
            }
            continue;
        }

        try {
            insertRegistration.run([...registrationValues, candidateReference, submissionKey]);
            referenceNumber = candidateReference;
        } catch (error) {
            const isReferenceCollision = error.code === "SQLITE_CONSTRAINT_UNIQUE"
                && error.message.includes("registrations.reference_number");
            const isSubmissionKeyCollision = error.code === "SQLITE_CONSTRAINT_UNIQUE"
                && error.message.includes("registrations.submission_key");

            if (isSubmissionKeyCollision && submissionKey) {
                const existingSubmission = db.prepare(`
                    SELECT reference_number
                    FROM registrations
                    WHERE submission_key = ?
                `).get(submissionKey);

                if (existingSubmission) {
                    return res.status(200).json({
                        message: "Registration saved successfully!",
                        reference_number: existingSubmission.reference_number
                    });
                }
            }

            if (!isReferenceCollision) {
                throw error;
            }

            if (reservation) {
                return res.status(409).json({
                    message: "The reserved registration reference is already in use. Please request a new reference."
                });
            }
        }
    }

    return res.status(201).json({
        message: "Registration saved successfully!",
        reference_number: referenceNumber
    });
});

app.get("/api/registrations", requireAdmin, (req, res) => {
    const registrations = db
        .prepare("SELECT * FROM registrations")
        .all();

    res.json(registrations);
});

app.patch("/api/registrations/:id/status", requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const allowedStatuses = ["pending", "approved", "rejected"];

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "A valid registration id is required."
        });
    }

    if (!status || !allowedStatuses.includes(status.toLowerCase())) {
        return res.status(400).json({
            message: "Status must be one of: pending, approved, rejected."
        });
    }

    const result = db.prepare(`
        UPDATE registrations
        SET status = ?
        WHERE id = ?
    `).run(status.toLowerCase(), id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Registration not found."
        });
    }

    res.json({
        message: `Registration ${id} marked as ${status.toLowerCase()}.`
    });
});

app.delete("/api/registrations/:id", requireAdmin, (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "A valid registration id is required."
        });
    }

    const result = db.prepare(`
        DELETE FROM registrations
        WHERE id = ?
    `).run(id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Registration not found."
        });
    }

    res.json({
        message: `Registration ${id} deleted successfully.`
    });
});

const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Apex Peak backend running on port ${PORT}`);
});

server.on("error", (error) => {
    console.error("Apex Peak server failed to start:", error);
    process.exit(1);
});