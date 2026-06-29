import { db } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patient_id');

    if (!patientId) {
      return Response.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    const patient = await db.getPatientById(patientId);
    if (!patient) {
      return Response.json({ error: 'Patient not found' }, { status: 404 });
    }

    const appointments = await db.getAppointmentsByPatient(patientId);
    const reports = await db.getReportsByPatient(patientId);
    const notes = await db.getNotesByPatient(patientId);

    // Don't return password
    const { password: _, ...patientData } = patient;

    return Response.json({
      success: true,
      patient: patientData,
      appointments,
      reports,
      notes,
    });
  } catch (error) {
    console.error('Doctor Patient Detail API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { patientId, noteText } = await request.json();

    if (!patientId || !noteText) {
      return Response.json(
        { error: 'patientId and noteText are required' },
        { status: 400 }
      );
    }

    const note = await db.addNote(patientId, noteText);
    return Response.json({ success: true, note }, { status: 201 });
  } catch (error) {
    console.error('Doctor Add Note API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
