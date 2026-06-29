import { db } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patient_id');

    if (!patientId) {
      return Response.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    const reports = await db.getReportsByPatient(patientId);
    return Response.json({ success: true, reports });
  } catch (error) {
    console.error('Fetch Reports API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { patientId, title, content, uploadedBy } = await request.json();

    if (!patientId || !title || !content) {
      return Response.json(
        { error: 'patientId, title, and content are required' },
        { status: 400 }
      );
    }

    const report = await db.uploadReport(patientId, title, content, uploadedBy);
    return Response.json({ success: true, report }, { status: 201 });
  } catch (error) {
    console.error('Upload Report API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
