import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

// Initialize database file if it does not exist
function initDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify(
        {
          patients: [],
          appointments: [],
          reports: [],
          notes: [],
        },
        null,
        2
      )
    );
  }
}

// Read database contents
function readDb() {
  initDb();
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading local DB:', error);
    return { patients: [], appointments: [], reports: [], notes: [] };
  }
}

// Write database contents
function writeDb(data) {
  initDb();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing to local DB:', error);
    return false;
  }
}

export const localDb = {
  // --- Patients ---
  getPatients: () => {
    return readDb().patients;
  },
  
  getPatientById: (id) => {
    return readDb().patients.find((p) => p.id === id) || null;
  },

  getPatientByEmail: (email) => {
    return readDb().patients.find((p) => p.email.toLowerCase() === email.toLowerCase()) || null;
  },

  createPatient: (email, password) => {
    const db = readDb();
    if (db.patients.some((p) => p.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('Email already registered');
    }
    const newPatient = {
      id: 'pat_' + Math.random().toString(36).substr(2, 9),
      email: email.toLowerCase(),
      password, // In a real app we'd hash this, but simple text is fine for this demo/exercise.
      first_name: '',
      last_name: '',
      dob: '',
      gender: '',
      phone: '',
      photo: '',
      onboarded: false,
      created_at: new Date().toISOString(),
    };
    db.patients.push(newPatient);
    writeDb(db);
    return newPatient;
  },

  updatePatientProfile: (id, data) => {
    const db = readDb();
    const index = db.patients.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Patient not found');
    
    db.patients[index] = {
      ...db.patients[index],
      ...data,
      onboarded: true, // Mark onboarded on save
    };
    writeDb(db);
    return db.patients[index];
  },

  resetPassword: (email, newPassword) => {
    const db = readDb();
    const index = db.patients.findIndex((p) => p.email.toLowerCase() === email.toLowerCase());
    if (index === -1) throw new Error('Email not found');
    db.patients[index].password = newPassword;
    writeDb(db);
    return true;
  },

  // --- Appointments ---
  getAppointments: () => {
    return readDb().appointments;
  },

  getAppointmentsByPatient: (patientId) => {
    return readDb().appointments.filter((a) => a.patient_id === patientId);
  },

  getAppointmentsByDate: (date) => {
    return readDb().appointments.filter((a) => a.date === date);
  },

  bookAppointment: (patientId, date, slot) => {
    const db = readDb();
    
    // Check if slot is already booked for that date
    const slotTaken = db.appointments.some(
      (a) => a.date === date && a.slot === slot && a.status !== 'cancelled'
    );
    if (slotTaken) throw new Error('This time slot is already booked.');

    const newAppointment = {
      id: 'apt_' + Math.random().toString(36).substr(2, 9),
      patient_id: patientId,
      date,
      slot,
      status: 'upcoming',
      created_at: new Date().toISOString(),
    };
    db.appointments.push(newAppointment);
    writeDb(db);
    return newAppointment;
  },

  rescheduleAppointment: (appointmentId, newDate, newSlot) => {
    const db = readDb();
    
    // Check if slot is already booked for that date by someone else
    const slotTaken = db.appointments.some(
      (a) => a.id !== appointmentId && a.date === newDate && a.slot === newSlot && a.status !== 'cancelled'
    );
    if (slotTaken) throw new Error('This time slot is already booked.');

    const index = db.appointments.findIndex((a) => a.id === appointmentId);
    if (index === -1) throw new Error('Appointment not found');

    db.appointments[index].date = newDate;
    db.appointments[index].slot = newSlot;
    db.appointments[index].updated_at = new Date().toISOString();
    writeDb(db);
    return db.appointments[index];
  },

  cancelAppointment: (appointmentId) => {
    const db = readDb();
    const index = db.appointments.findIndex((a) => a.id === appointmentId);
    if (index === -1) throw new Error('Appointment not found');
    db.appointments[index].status = 'cancelled';
    writeDb(db);
    return db.appointments[index];
  },

  // --- Reports ---
  getReports: () => {
    return readDb().reports;
  },

  getReportsByPatient: (patientId) => {
    return readDb().reports
      .filter((r) => r.patient_id === patientId)
      .sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date));
  },

  uploadReport: (patientId, title, content, uploadedBy) => {
    const db = readDb();
    const newReport = {
      id: 'rep_' + Math.random().toString(36).substr(2, 9),
      patient_id: patientId,
      title,
      content, // Base64 string of file
      uploaded_by: uploadedBy || 'patient',
      upload_date: new Date().toISOString(),
    };
    db.reports.push(newReport);
    writeDb(db);
    return newReport;
  },

  // --- Notes (Doctor Only) ---
  getNotesByPatient: (patientId) => {
    return readDb().notes
      .filter((n) => n.patient_id === patientId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  addNote: (patientId, noteText) => {
    const db = readDb();
    const newNote = {
      id: 'note_' + Math.random().toString(36).substr(2, 9),
      patient_id: patientId,
      note_text: noteText,
      created_at: new Date().toISOString(),
    };
    db.notes.push(newNote);
    writeDb(db);
    return newNote;
  },
};
