import { db } from '@/lib/db';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const patient = await db.createPatient(email, password);
    // Don't return password
    const { password: _, ...patientData } = patient;
    
    return Response.json({ success: true, user: patientData }, { status: 201 });
  } catch (error) {
    if (error.message === 'Email already registered') {
      return Response.json(
        { error: 'Email already registered', code: 'EMAIL_EXISTS' },
        { status: 409 }
      );
    }
    console.error('Registration API Error:', error);
    return Response.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
