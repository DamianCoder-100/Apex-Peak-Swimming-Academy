const Database = require("better-sqlite3");

const db = new Database("apexpeak.db");

console.log("Apex Peak database connected!");
db.exec(`
    CREATE TABLE IF NOT EXISTS registrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'pending',
        reference_number TEXT UNIQUE,
        submission_key TEXT UNIQUE,

        participant_type TEXT,
        swimmer_photo TEXT,
        full_name TEXT,
        date_of_birth TEXT,
        age INTEGER,
        gender TEXT,
        home_address TEXT,
        school TEXT,

        parent_name TEXT,
        relationship TEXT,
        phone TEXT,
        email TEXT,
        available_days TEXT,

        emergency_name TEXT,
        emergency_relationship TEXT,
        emergency_phone TEXT,

        experience TEXT,
        experience_other TEXT,

        medical_conditions TEXT,
        medical_other TEXT,
        medical_details TEXT,
        current_medications TEXT,
        physician TEXT,
        physician_phone TEXT,

        health_declaration TEXT,
        health_declaration_doc TEXT,
        photo_consent TEXT,
        emergency_medical_consent TEXT,
        acknowledgement_risk TEXT,
        liability_waiver TEXT,
        program_policies TEXT,
        declaration_agree TEXT,
        parent_signature TEXT,
        today_date TEXT
    )
`);

const registrationColumns = db.prepare("PRAGMA table_info(registrations)").all();
const hasReferenceNumberColumn = registrationColumns.some((column) => column.name === "reference_number");

if (!hasReferenceNumberColumn) {
    db.exec("ALTER TABLE registrations ADD COLUMN reference_number TEXT");
}

const referenceNumberIndexes = db.prepare("PRAGMA index_list(registrations)").all();
const hasUniqueReferenceNumberIndex = referenceNumberIndexes.some((index) => {
    if (!index.unique) {
        return false;
    }

    const escapedIndexName = index.name.replace(/"/g, '""');
    const indexedColumns = db.prepare(`PRAGMA index_info("${escapedIndexName}")`).all();

    return indexedColumns.length === 1 && indexedColumns[0].name === "reference_number";
});

if (!hasUniqueReferenceNumberIndex) {
    db.exec(`
        CREATE UNIQUE INDEX registrations_reference_number_unique
        ON registrations(reference_number)
    `);
}

const hasSubmissionKeyColumn = registrationColumns.some((column) => column.name === "submission_key");
if (!hasSubmissionKeyColumn) {
    db.exec("ALTER TABLE registrations ADD COLUMN submission_key TEXT");
}

const hasUniqueSubmissionKeyIndex = db.prepare("PRAGMA index_list(registrations)").all().some((index) => {
    if (!index.unique) {
        return false;
    }

    const escapedIndexName = index.name.replace(/"/g, '""');
    const indexedColumns = db.prepare(`PRAGMA index_info("${escapedIndexName}")`).all();

    return indexedColumns.length === 1 && indexedColumns[0].name === "submission_key";
});

if (!hasUniqueSubmissionKeyIndex) {
    db.exec(`
        CREATE UNIQUE INDEX registrations_submission_key_unique
        ON registrations(submission_key)
    `);
}

db.exec(`
    CREATE TABLE IF NOT EXISTS registration_reference_reservations (
        submission_key TEXT PRIMARY KEY,
        reference_number TEXT NOT NULL UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

module.exports = db;