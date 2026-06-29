import { db } from '@/lib/db';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json(
        { error: 'Email and new password are required' },
        { status: 400 }
      );
    }

    try {
      await db.resetPassword(email, password);
      return Response.json({ success: true, message: 'Password reset successfully' });
    } catch (e) {
      if (e.message === 'Email not found') {
        return Response.json(
          { error: 'Email not found' },
          { status: 404 }
        );
      }
      throw e;
    }
  } catch (error) {
    console.error('Password Reset API Error:', error);
    return Response.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
