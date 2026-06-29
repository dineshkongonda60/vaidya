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

    // Check if it's Doctor (Admin/Admin)
    if (email.toLowerCase() === 'admin' && password === 'Admin') {
      return Response.json({
        success: true,
        role: 'doctor',
        user: { id: 'admin', email: 'admin', first_name: 'Doctor', last_name: 'Admin' }
      });
    }

    // Otherwise treat as patient login
    const patient = await db.getPatientByEmail(email);
    if (!patient || patient.password !== password) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Don't return password
    const { password: _, ...patientData } = patient;

    return Response.json({
      success: true,
      role: 'patient',
      user: patientData
    });
  } catch (error) {
    console.error('Login API Error:', error);
    return Response.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
