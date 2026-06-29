import { db } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date'); // YYYY-MM-DD

    if (!date) {
      return Response.json({ error: 'Date (date) is required' }, { status: 400 });
    }

    const allPatients = await db.getPatients();
    const allReports = await db.getReports();
    const allAppointments = await db.getAppointments();

    // Get today's bookings (excluding cancelled ones)
    const todaysAppointments = allAppointments.filter(
      (a) => a.date === date && a.status !== 'cancelled'
    );

    // Map patient details into the bookings
    const todaysBookings = todaysAppointments.map((apt) => {
      const patient = allPatients.find((p) => p.id === apt.patient_id);
      return {
        id: apt.id,
        patient_id: apt.patient_id,
        slot: apt.slot,
        status: apt.status,
        patient_name: patient ? `${patient.first_name || ''} ${patient.last_name || ''}`.trim() || patient.email : 'Unknown Patient',
        patient_photo: patient ? patient.photo : '',
        patient_phone: patient ? patient.phone : '',
      };
    });

    // Sort today's bookings by slot time
    todaysBookings.sort((a, b) => a.slot.localeCompare(b.slot));

    return Response.json({
      success: true,
      metrics: {
        totalPatients: allPatients.length,
        todaysBookingsCount: todaysBookings.length,
        totalReports: allReports.length,
      },
      todaysBookings,
      patients: allPatients.map(p => {
        const { password: _, ...pData } = p;
        return pData;
      })
    });
  } catch (error) {
    console.error('Doctor Dashboard API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
