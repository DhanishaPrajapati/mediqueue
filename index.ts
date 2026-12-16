import {
  loadState,
  saveState,
  todayIsoDate,
  findDoctorMatch,
  getOrCreateQueue,
  syncAppointmentQueueFields,
  getOrCreatePatient
} from './internal/clinicStore';
import { predictWaitTime } from './internal/queuePredictor';
import { extractTestsFromText } from './internal/diagnosticExtractor';

/**
 * MediQueue Clinical & Queue Operations Service.
 * Plain static methods exposed directly as MCP tools by Graftcode Gateway.
 */
export class MediQueueService {
  /**
   * List all hospitals and clinical departments available in MediQueue as JSON.
   */
  static listHospitalsAndDepartments(): string {
    const state = loadState();
    return JSON.stringify({
      hospitals: state.hospitals.map((h) => ({
        id: h.id,
        name: h.name,
        city: h.city,
        address: h.address,
        phone: h.phone,
        rating: h.rating
      })),
      departments: state.departments.map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        floor: d.floor,
        description: d.description,
        hospitalId: d.hospitalId
      }))
    });
  }

  /**
   * Search doctors by name, specialization, or department and return live slot availability as JSON.
   * @param query Free-text search across doctor name or specialization (pass empty string "" for all doctors)
   * @param departmentName Department filter e.g. Cardiology, Pathology, Biochemistry, Endocrinology, Radiology, General Medicine (pass "" for all)
   * @param date Target appointment date in YYYY-MM-DD format (pass "" for today)
   */
  static searchDoctors(query: string, departmentName: string, date: string): string {
    const state = loadState();
    const targetDate = (date || '').trim() || todayIsoDate();
    const q = (query || '').trim().toLowerCase();
    const deptQ = (departmentName || '').trim().toLowerCase();

    let matched = state.doctors;
    if (deptQ && deptQ !== 'all') {
      matched = matched.filter((d) => d.departmentName.toLowerCase().includes(deptQ));
    }
    if (q) {
      matched = matched.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q) ||
          d.departmentName.toLowerCase().includes(q)
      );
    }

    const doctors = matched.map((doc) => {
      const bookedSlots = new Set(
        state.appointments
          .filter(
            (a) =>
              a.doctorId === doc.id &&
              a.date === targetDate &&
              a.status !== 'Cancelled' &&
              a.status !== 'Skipped'
          )
          .map((a) => a.slotTime)
      );

      const availableSlots = doc.slots.filter((s) => !bookedSlots.has(s));

      return {
        id: doc.id,
        name: doc.name,
        departmentName: doc.departmentName,
        hospitalName: doc.hospitalName,
        specialization: doc.specialization,
        qualification: doc.qualification,
        roomNumber: doc.roomNumber,
        averageConsultationTime: doc.averageConsultationTime,
        consultationFee: doc.consultationFee,
        status: doc.status,
        availableSlotsCount: availableSlots.length,
        availableSlots,
        targetDate
      };
    });

    return JSON.stringify({ count: doctors.length, doctors });
  }

  /**
   * Get the live OPD queue status, current token, and waiting patients for a doctor as JSON.
   * @param doctorIdOrName Doctor ID (e.g. doc-smith), doctor name (e.g. Dr. Sarah Smith), or department name (e.g. Pathology)
   * @param date Queue date in YYYY-MM-DD format (pass "" for today)
   */
  static getLiveQueueStatus(doctorIdOrName: string, date: string): string {
    const state = loadState();
    const targetDate = (date || '').trim() || todayIsoDate();
    const doctor = findDoctorMatch(state, doctorIdOrName);
    if (!doctor) {
      throw new Error(`Doctor not found for query: ${doctorIdOrName}`);
    }

    const queue = getOrCreateQueue(state, doctor, targetDate);
    syncAppointmentQueueFields(state, queue);
    saveState(state);

    const waitingCount = queue.activeQueue.filter((q) => q.status === 'Waiting').length;

    return JSON.stringify({
      doctorId: doctor.id,
      doctorName: doctor.name,
      departmentName: doctor.departmentName,
      hospitalName: doctor.hospitalName,
      date: targetDate,
      currentToken: queue.currentToken,
      currentPatientName: queue.currentPatientName,
      doctorStatus: queue.doctorStatus,
      averageConsultationTime: queue.averageConsultationTime,
      waitingCount,
      activeQueue: queue.activeQueue
    });
  }

  /**
   * Predict patient waiting time in minutes based on patients ahead, consultation duration, and doctor status.
   * @param patientsAhead Number of patients currently waiting ahead
   * @param averageConsultationTime Average consultation duration in minutes per patient
   * @param doctorStatus Doctor availability status: Available, Busy, or On Break
   */
  static predictWaitTimeMinutes(
    patientsAhead: number,
    averageConsultationTime: number,
    doctorStatus: string
  ): number {
    const prediction = predictWaitTime(patientsAhead, averageConsultationTime, doctorStatus, patientsAhead);
    return prediction.estimatedMinutes;
  }

  /**
   * Book a patient appointment, assign a queue token, and recalculate live wait times. Returns booking JSON.
   * @param patientName Full name of the patient (e.g. John Doe)
   * @param patientEmail Patient email address (e.g. patient@mediqueue.test)
   * @param doctorIdOrName Doctor ID, name, or department name
   * @param date Appointment date in YYYY-MM-DD format (pass "" for today)
   * @param slotTime Requested time slot (e.g. 10:20 AM) or "" for next available slot
   * @param symptoms Reason for visit or diagnostic tests to perform
   */
  static bookAppointment(
    patientName: string,
    patientEmail: string,
    doctorIdOrName: string,
    date: string,
    slotTime: string,
    symptoms: string
  ): string {
    const state = loadState();
    const targetDate = (date || '').trim() || todayIsoDate();
    const doctor = findDoctorMatch(state, doctorIdOrName);
    if (!doctor) {
      throw new Error(`Doctor not found for query: ${doctorIdOrName}`);
    }

    const patient = getOrCreatePatient(state, patientName, patientEmail);
    const queue = getOrCreateQueue(state, doctor, targetDate);

    const existingCount = state.appointments.filter(
      (a) => a.doctorId === doctor.id && a.date === targetDate
    ).length;
    const tokenNumber = existingCount + 1;

    const bookedSlots = new Set(
      state.appointments
        .filter(
          (a) =>
            a.doctorId === doctor.id &&
            a.date === targetDate &&
            a.status !== 'Cancelled' &&
            a.status !== 'Skipped'
        )
        .map((a) => a.slotTime)
    );
    const chosenSlot =
      (slotTime || '').trim() ||
      doctor.slots.find((s) => !bookedSlots.has(s)) ||
      '11:00 AM';

    const waitingAhead = queue.activeQueue.filter((p) => p.status === 'Waiting').length;
    const prediction = predictWaitTime(
      waitingAhead,
      queue.averageConsultationTime,
      queue.doctorStatus,
      queue.activeQueue.length
    );

    const appointmentId = `apt-${Date.now()}-${tokenNumber}`;
    state.appointments.push({
      id: appointmentId,
      patientId: patient.id,
      patientName: patient.name,
      patientEmail: patient.email,
      doctorId: doctor.id,
      doctorName: doctor.name,
      hospitalId: doctor.hospitalId,
      hospitalName: doctor.hospitalName,
      departmentId: doctor.departmentId,
      departmentName: doctor.departmentName,
      date: targetDate,
      slotTime: chosenSlot,
      tokenNumber,
      symptoms: (symptoms || '').trim() || 'General Checkup',
      status: 'In Queue',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes,
      createdAt: new Date().toISOString()
    });

    queue.activeQueue.push({
      appointmentId,
      patientId: patient.id,
      patientName: patient.name,
      tokenNumber,
      status: 'Waiting',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes,
      consultationStartTime: '',
      consultationEndTime: ''
    });

    syncAppointmentQueueFields(state, queue);
    saveState(state);

    const updatedEntry = queue.activeQueue.find((q) => q.appointmentId === appointmentId);
    const finalWait = updatedEntry ? updatedEntry.estimatedWaitMinutes : prediction.estimatedMinutes;
    const finalPos = updatedEntry ? updatedEntry.queuePosition : waitingAhead + 1;
    const finalPrediction = predictWaitTime(
      Math.max(0, finalPos - 1),
      queue.averageConsultationTime,
      queue.doctorStatus,
      queue.activeQueue.length
    );

    return JSON.stringify({
      success: true,
      message: `Booked Token #${tokenNumber} with ${doctor.name} (${doctor.departmentName}) for ${patient.name}`,
      appointmentId,
      tokenNumber,
      doctorName: doctor.name,
      departmentName: doctor.departmentName,
      roomNumber: doctor.roomNumber,
      date: targetDate,
      slotTime: chosenSlot,
      queuePosition: finalPos,
      estimatedWaitMinutes: finalWait,
      formattedWaitTime: finalPrediction.formattedWaitTime
    });
  }

  /**
   * Reschedule an existing appointment to a new date and time slot and recalculate affected queues.
   * @param appointmentId Appointment ID (e.g. apt-3)
   * @param newDate New date in YYYY-MM-DD format
   * @param newSlotTime New slot time (e.g. 02:20 PM)
   */
  static rescheduleAppointment(
    appointmentId: string,
    newDate: string,
    newSlotTime: string
  ): string {
    const state = loadState();
    const apt = state.appointments.find((a) => a.id === appointmentId);
    if (!apt) {
      throw new Error(`Appointment not found: ${appointmentId}`);
    }

    const doctor = state.doctors.find((d) => d.id === apt.doctorId);
    if (!doctor) {
      throw new Error(`Doctor not found for appointment: ${appointmentId}`);
    }

    const oldQueue = state.queues.find((q) => q.doctorId === apt.doctorId && q.date === apt.date);
    if (oldQueue) {
      oldQueue.activeQueue = oldQueue.activeQueue.filter((q) => q.appointmentId !== apt.id);
      syncAppointmentQueueFields(state, oldQueue);
    }

    const targetDate = (newDate || '').trim() || todayIsoDate();
    const targetSlot = (newSlotTime || '').trim() || '02:00 PM';
    const newQueue = getOrCreateQueue(state, doctor, targetDate);

    const newCount = state.appointments.filter(
      (a) => a.doctorId === doctor.id && a.date === targetDate
    ).length;
    const newToken = newCount + 1;
    const waitingAhead = newQueue.activeQueue.filter((p) => p.status === 'Waiting').length;
    const prediction = predictWaitTime(
      waitingAhead,
      newQueue.averageConsultationTime,
      newQueue.doctorStatus,
      newQueue.activeQueue.length
    );

    apt.date = targetDate;
    apt.slotTime = targetSlot;
    apt.tokenNumber = newToken;
    apt.status = 'In Queue';
    apt.queuePosition = waitingAhead + 1;
    apt.estimatedWaitMinutes = prediction.estimatedMinutes;

    newQueue.activeQueue.push({
      appointmentId: apt.id,
      patientId: apt.patientId,
      patientName: apt.patientName,
      tokenNumber: newToken,
      status: 'Waiting',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes,
      consultationStartTime: '',
      consultationEndTime: ''
    });

    syncAppointmentQueueFields(state, newQueue);
    saveState(state);

    return JSON.stringify({
      success: true,
      message: `Rescheduled appointment ${apt.id} to ${targetDate} at ${targetSlot} (Token #${newToken})`,
      appointmentId: apt.id,
      tokenNumber: newToken,
      doctorName: doctor.name,
      departmentName: doctor.departmentName,
      date: targetDate,
      slotTime: targetSlot,
      queuePosition: apt.queuePosition,
      estimatedWaitMinutes: apt.estimatedWaitMinutes,
      formattedWaitTime: prediction.formattedWaitTime
    });
  }

  /**
   * Cancel an appointment and remove it from the doctor's active queue.
   * @param appointmentId Appointment ID to cancel (e.g. apt-3)
   */
  static cancelAppointment(appointmentId: string): string {
    const state = loadState();
    const apt = state.appointments.find((a) => a.id === appointmentId);
    if (!apt) {
      throw new Error(`Appointment not found: ${appointmentId}`);
    }

    apt.status = 'Cancelled';
    apt.queuePosition = 0;
    apt.estimatedWaitMinutes = 0;

    const queue = state.queues.find((q) => q.doctorId === apt.doctorId && q.date === apt.date);
    if (queue) {
      queue.activeQueue = queue.activeQueue.filter((q) => q.appointmentId !== apt.id);
      syncAppointmentQueueFields(state, queue);
    }

    saveState(state);

    return JSON.stringify({
      success: true,
      message: `Cancelled appointment ${apt.id} for ${apt.patientName}`,
      appointment: apt
    });
  }

  /**
   * List all appointments for a patient by name or email, including current live queue positions, as JSON.
   * @param patientNameOrEmail Patient full name (e.g. John Doe) or email (e.g. patient@mediqueue.test). Pass "" for all appointments.
   */
  static getPatientAppointments(patientNameOrEmail: string): string {
    const state = loadState();
    const q = (patientNameOrEmail || '').trim().toLowerCase();
    const matched = q
      ? state.appointments.filter(
          (a) =>
            a.patientName.toLowerCase().includes(q) ||
            a.patientEmail.toLowerCase().includes(q)
        )
      : state.appointments;

    return JSON.stringify({
      count: matched.length,
      appointments: matched
    });
  }

  /**
   * Advance a doctor's live queue: marks the current patient Completed and calls the next Waiting patient.
   * @param doctorIdOrName Doctor ID, doctor name, or department name
   * @param date Queue date in YYYY-MM-DD format (pass "" for today)
   */
  static advanceDoctorQueue(doctorIdOrName: string, date: string): string {
    const state = loadState();
    const targetDate = (date || '').trim() || todayIsoDate();
    const doctor = findDoctorMatch(state, doctorIdOrName);
    if (!doctor) {
      throw new Error(`Doctor not found for query: ${doctorIdOrName}`);
    }

    const queue = getOrCreateQueue(state, doctor, targetDate);
    const nowIso = new Date().toISOString();

    const currentIdx = queue.activeQueue.findIndex((p) => p.status === 'With Doctor');
    if (currentIdx !== -1) {
      queue.activeQueue[currentIdx].status = 'Completed';
      queue.activeQueue[currentIdx].consultationEndTime = nowIso;
    }

    const nextIdx = queue.activeQueue.findIndex((p) => p.status === 'Waiting');
    let message = 'Queue cleared - no patients waiting';
    if (nextIdx !== -1) {
      const next = queue.activeQueue[nextIdx];
      next.status = 'With Doctor';
      next.consultationStartTime = nowIso;
      queue.currentToken = next.tokenNumber;
      queue.currentPatientName = next.patientName;
      message = `Called Token #${next.tokenNumber}: ${next.patientName}`;
    } else {
      queue.currentPatientName = 'Queue Cleared - No Patients Waiting';
    }

    syncAppointmentQueueFields(state, queue);
    saveState(state);

    return JSON.stringify({
      success: true,
      message,
      doctorName: doctor.name,
      date: targetDate,
      currentToken: queue.currentToken,
      currentPatientName: queue.currentPatientName,
      waitingCount: queue.activeQueue.filter((p) => p.status === 'Waiting').length,
      activeQueue: queue.activeQueue
    });
  }

  /**
   * Update a doctor's availability status (Available, Busy, or On Break) and recalculate live queue wait times.
   * @param doctorIdOrName Doctor ID, doctor name, or department name
   * @param status New status: Available, Busy, or On Break
   */
  static updateDoctorStatus(doctorIdOrName: string, status: string): string {
    const allowed = ['Available', 'Busy', 'On Break'];
    if (!allowed.includes(status)) {
      throw new Error(`Invalid status '${status}'. Must be one of: Available, Busy, On Break`);
    }

    const state = loadState();
    const doctor = findDoctorMatch(state, doctorIdOrName);
    if (!doctor) {
      throw new Error(`Doctor not found for query: ${doctorIdOrName}`);
    }

    const today = todayIsoDate();
    doctor.status = status;
    const queue = getOrCreateQueue(state, doctor, today);
    queue.doctorStatus = status;

    syncAppointmentQueueFields(state, queue);
    saveState(state);

    return JSON.stringify({
      success: true,
      message: `Updated ${doctor.name} status to ${status} and recalculated queue wait times`,
      doctorName: doctor.name,
      doctorStatus: doctor.status,
      date: today,
      currentToken: queue.currentToken,
      currentPatientName: queue.currentPatientName,
      waitingCount: queue.activeQueue.filter((p) => p.status === 'Waiting').length,
      activeQueue: queue.activeQueue
    });
  }

  /**
   * Extract diagnostic tests from prescription or lab report text and map each test to its hospital department.
   * @param reportText Raw text of a diagnostic lab slip, prescription, or clinical test list
   */
  static analyzeDiagnosticReport(reportText: string): string {
    return JSON.stringify(extractTestsFromText(reportText));
  }

  /**
   * Get hospital-wide operational analytics including total patients, active queues, and average wait time.
   */
  static getHospitalAnalytics(): string {
    const state = loadState();
    const today = todayIsoDate();
    const queuesToday = state.queues.filter((q) => q.date === today);

    let totalWait = 0;
    let waitingCount = 0;
    for (const q of queuesToday) {
      for (const item of q.activeQueue) {
        if (item.status === 'Waiting') {
          totalWait += item.estimatedWaitMinutes || 0;
          waitingCount += 1;
        }
      }
    }

    return JSON.stringify({
      date: today,
      totalPatients: state.patients.length,
      todayAppointments: state.appointments.filter((a) => a.date === today).length,
      activeQueues: queuesToday.filter((q) => q.status === 'Active').length,
      doctorsActive: state.doctors.filter((d) => d.status === 'Available' || d.status === 'Busy').length,
      averageWaitingTimeMinutes: waitingCount > 0 ? Math.round(totalWait / waitingCount) : 15
    });
  }
}
