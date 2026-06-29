import { db } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patient_id');
    const date = searchParams.get('date');

    if (patientId) {
      const appointments = await db.getAppointmentsByPatient(patientId);
      return Response.json({ success: true, appointments });
    }

    if (date) {
      const bookedAppointments = await db.getAppointmentsByDate(date);
      // Map to just slots to make it easy for frontend to check availability
      const bookedSlots = bookedAppointments.map((a) => a.slot);
      return Response.json({ success: true, bookedSlots });
    }

    // Default return all appointments (useful for diagnostics)
    const appointments = await db.getAppointments();
    return Response.json({ success: true, appointments });
  } catch (error) {
    console.error('Fetch Appointments API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { patientId, date, slot } = await request.json();

    if (!patientId || !date || !slot) {
      return Response.json(
        { error: 'patientId, date, and slot are required' },
        { status: 400 }
      );
    }

    try {
      const appointment = await db.bookAppointment(patientId, date, slot);
      return Response.json({ success: true, appointment }, { status: 201 });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
  } catch (error) {
    console.error('Book Appointment API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { appointmentId, newDate, newSlot, status } = await request.json();

    if (!appointmentId) {
      return Response.json({ error: 'appointmentId is required' }, { status: 400 });
    }

    // Handle cancellation
    if (status === 'cancelled') {
      const appointment = await db.cancelAppointment(appointmentId);
      return Response.json({ success: true, appointment });
    }

    if (!newDate || !newSlot) {
      return Response.json(
        { error: 'newDate and newSlot are required for rescheduling' },
        { status: 400 }
      );
    }

    try {
      const appointment = await db.rescheduleAppointment(appointmentId, newDate, newSlot);
      return Response.json({ success: true, appointment });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
  } catch (error) {
    console.error('Update Appointment API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
