import { db } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return Response.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    const patient = await db.getPatientById(id);
    if (!patient) {
      return Response.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Don't return password
    const { password: _, ...patientData } = patient;
    return Response.json({ success: true, patient: patientData });
  } catch (error) {
    console.error('Get Patient Profile API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { id, ...profileData } = await request.json();

    if (!id) {
      return Response.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    const updatedPatient = await db.updatePatientProfile(id, profileData);
    // Don't return password
    const { password: _, ...patientData } = updatedPatient;

    return Response.json({ success: true, patient: patientData });
  } catch (error) {
    console.error('Update Patient Profile API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
