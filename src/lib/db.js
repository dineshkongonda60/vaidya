import { sql } from '@vercel/postgres';
import { localDb } from './localDb';

// Check if we are running in Vercel Postgres mode
const isProdDb = !!process.env.POSTGRES_URL;

// Run initial schema migrations on Vercel Postgres
let migrationsRun = false;
async function runMigrations() {
  if (migrationsRun || !isProdDb) return;
  try {
    // Create patients table
    await sql`
      CREATE TABLE IF NOT EXISTS patients (
        id VARCHAR(50) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        dob VARCHAR(20),
        gender VARCHAR(10),
        phone VARCHAR(30),
        photo TEXT,
        onboarded BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Create appointments table
    await sql`
      CREATE TABLE IF NOT EXISTS appointments (
        id VARCHAR(50) PRIMARY KEY,
        patient_id VARCHAR(50) REFERENCES patients(id),
        date VARCHAR(20) NOT NULL,
        slot VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'upcoming',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP
      );
    `;

    // Create reports table
    await sql`
      CREATE TABLE IF NOT EXISTS reports (
        id VARCHAR(50) PRIMARY KEY,
        patient_id VARCHAR(50) REFERENCES patients(id),
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        uploaded_by VARCHAR(20) DEFAULT 'patient',
        upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Create notes table
    await sql`
      CREATE TABLE IF NOT EXISTS notes (
        id VARCHAR(50) PRIMARY KEY,
        patient_id VARCHAR(50) REFERENCES patients(id),
        note_text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    migrationsRun = true;
    console.log('Vercel Postgres database migrations completed successfully.');
  } catch (error) {
    console.error('Failed to run Vercel Postgres migrations:', error);
  }
}

// Database wrapper that switches between Vercel Postgres and Local JSON DB
export const db = {
  // --- Patients ---
  getPatients: async () => {
    if (!isProdDb) return localDb.getPatients();
    await runMigrations();
    const { rows } = await sql`SELECT * FROM patients ORDER BY created_at DESC;`;
    return rows;
  },

  getPatientById: async (id) => {
    if (!isProdDb) return localDb.getPatientById(id);
    await runMigrations();
    const { rows } = await sql`SELECT * FROM patients WHERE id = ${id};`;
    return rows[0] || null;
  },

  getPatientByEmail: async (email) => {
    if (!isProdDb) return localDb.getPatientByEmail(email);
    await runMigrations();
    const normalized = email.toLowerCase();
    const { rows } = await sql`SELECT * FROM patients WHERE LOWER(email) = ${normalized};`;
    return rows[0] || null;
  },

  createPatient: async (email, password) => {
    if (!isProdDb) return localDb.createPatient(email, password);
    await runMigrations();
    const normalized = email.toLowerCase();
    
    // Check if email already exists in SQL database
    const existing = await db.getPatientByEmail(email);
    if (existing) {
      throw new Error('Email already registered');
    }

    const id = 'pat_' + Math.random().toString(36).substr(2, 9);
    const onboarded = false;
    const createdAt = new Date().toISOString();
    
    await sql`
      INSERT INTO patients (id, email, password, onboarded, created_at)
      VALUES (${id}, ${normalized}, ${password}, ${onboarded}, ${createdAt});
    `;

    return { id, email: normalized, password, onboarded, created_at: createdAt };
  },

  updatePatientProfile: async (id, data) => {
    if (!isProdDb) return localDb.updatePatientProfile(id, data);
    await runMigrations();

    const patient = await db.getPatientById(id);
    if (!patient) throw new Error('Patient not found');

    const updated = {
      first_name: data.first_name !== undefined ? data.first_name : patient.first_name,
      last_name: data.last_name !== undefined ? data.last_name : patient.last_name,
      dob: data.dob !== undefined ? data.dob : patient.dob,
      gender: data.gender !== undefined ? data.gender : patient.gender,
      phone: data.phone !== undefined ? data.phone : patient.phone,
      photo: data.photo !== undefined ? data.photo : patient.photo,
      onboarded: true
    };

    await sql`
      UPDATE patients
      SET first_name = ${updated.first_name},
          last_name = ${updated.last_name},
          dob = ${updated.dob},
          gender = ${updated.gender},
          phone = ${updated.phone},
          photo = ${updated.photo},
          onboarded = ${updated.onboarded}
      WHERE id = ${id};
    `;

    return { id, ...updated, email: patient.email, password: patient.password, created_at: patient.created_at };
  },

  resetPassword: async (email, newPassword) => {
    if (!isProdDb) return localDb.resetPassword(email, newPassword);
    await runMigrations();

    const normalized = email.toLowerCase();
    const patient = await db.getPatientByEmail(email);
    if (!patient) throw new Error('Email not found');

    await sql`
      UPDATE patients
      SET password = ${newPassword}
      WHERE LOWER(email) = ${normalized};
    `;
    return true;
  },

  // --- Appointments ---
  getAppointments: async () => {
    if (!isProdDb) return localDb.getAppointments();
    await runMigrations();
    const { rows } = await sql`SELECT * FROM appointments ORDER BY date ASC, slot ASC;`;
    return rows;
  },

  getAppointmentsByPatient: async (patientId) => {
    if (!isProdDb) return localDb.getAppointmentsByPatient(patientId);
    await runMigrations();
    const { rows } = await sql`
      SELECT * FROM appointments 
      WHERE patient_id = ${patientId} 
      ORDER BY date DESC, slot DESC;
    `;
    return rows;
  },

  getAppointmentsByDate: async (date) => {
    if (!isProdDb) return localDb.getAppointmentsByDate(date);
    await runMigrations();
    const { rows } = await sql`
      SELECT * FROM appointments 
      WHERE date = ${date} AND status != 'cancelled';
    `;
    return rows;
  },

  bookAppointment: async (patientId, date, slot) => {
    if (!isProdDb) return localDb.bookAppointment(patientId, date, slot);
    await runMigrations();

    // Check if slot is taken on Vercel Postgres
    const { rows } = await sql`
      SELECT * FROM appointments
      WHERE date = ${date} AND slot = ${slot} AND status != 'cancelled';
    `;
    if (rows.length > 0) {
      throw new Error('This time slot is already booked.');
    }

    const id = 'apt_' + Math.random().toString(36).substr(2, 9);
    const status = 'upcoming';
    const createdAt = new Date().toISOString();

    await sql`
      INSERT INTO appointments (id, patient_id, date, slot, status, created_at)
      VALUES (${id}, ${patientId}, ${date}, ${slot}, ${status}, ${createdAt});
    `;

    return { id, patient_id: patientId, date, slot, status, created_at: createdAt };
  },

  rescheduleAppointment: async (appointmentId, newDate, newSlot) => {
    if (!isProdDb) return localDb.rescheduleAppointment(appointmentId, newDate, newSlot);
    await runMigrations();

    // Check if slot is taken by another appointment
    const { rows: slotTaken } = await sql`
      SELECT * FROM appointments
      WHERE id != ${appointmentId} AND date = ${newDate} AND slot = ${newSlot} AND status != 'cancelled';
    `;
    if (slotTaken.length > 0) {
      throw new Error('This time slot is already booked.');
    }

    const updatedAt = new Date().toISOString();
    await sql`
      UPDATE appointments
      SET date = ${newDate}, slot = ${newSlot}, updated_at = ${updatedAt}
      WHERE id = ${appointmentId};
    `;

    const { rows } = await sql`SELECT * FROM appointments WHERE id = ${appointmentId};`;
    return rows[0] || null;
  },

  cancelAppointment: async (appointmentId) => {
    if (!isProdDb) return localDb.cancelAppointment(appointmentId);
    await runMigrations();

    await sql`
      UPDATE appointments
      SET status = 'cancelled'
      WHERE id = ${appointmentId};
    `;

    const { rows } = await sql`SELECT * FROM appointments WHERE id = ${appointmentId};`;
    return rows[0] || null;
  },

  // --- Reports ---
  getReports: async () => {
    if (!isProdDb) return localDb.getReports();
    await runMigrations();
    const { rows } = await sql`SELECT * FROM reports ORDER BY upload_date DESC;`;
    return rows;
  },

  getReportsByPatient: async (patientId) => {
    if (!isProdDb) return localDb.getReportsByPatient(patientId);
    await runMigrations();
    const { rows } = await sql`
      SELECT * FROM reports 
      WHERE patient_id = ${patientId} 
      ORDER BY upload_date DESC;
    `;
    return rows;
  },

  uploadReport: async (patientId, title, content, uploadedBy = 'patient') => {
    if (!isProdDb) return localDb.uploadReport(patientId, title, content, uploadedBy);
    await runMigrations();

    const id = 'rep_' + Math.random().toString(36).substr(2, 9);
    const uploadDate = new Date().toISOString();

    await sql`
      INSERT INTO reports (id, patient_id, title, content, uploaded_by, upload_date)
      VALUES (${id}, ${patientId}, ${title}, ${content}, ${uploadedBy}, ${uploadDate});
    `;

    return { id, patient_id: patientId, title, content, uploaded_by: uploadedBy, upload_date: uploadDate };
  },

  // --- Notes (Doctor Only) ---
  getNotesByPatient: async (patientId) => {
    if (!isProdDb) return localDb.getNotesByPatient(patientId);
    await runMigrations();
    const { rows } = await sql`
      SELECT * FROM notes 
      WHERE patient_id = ${patientId} 
      ORDER BY created_at DESC;
    `;
    return rows;
  },

  addNote: async (patientId, noteText) => {
    if (!isProdDb) return localDb.addNote(patientId, noteText);
    await runMigrations();

    const id = 'note_' + Math.random().toString(36).substr(2, 9);
    const createdAt = new Date().toISOString();

    await sql`
      INSERT INTO notes (id, patient_id, note_text, created_at)
      VALUES (${id}, ${patientId}, ${noteText}, ${createdAt});
    `;

    return { id, patient_id: patientId, note_text: noteText, created_at: createdAt };
  },
};
