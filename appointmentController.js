const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Department = require('../models/Department');
const Hospital = require('../models/Hospital');
const QueuePredictor = require('../services/queuePredictorService');

// Helper to get or create today's queue for a doctor
async function getOrCreateDoctorQueue(doctorId, departmentId, hospitalId, date) {
  let queue = await Queue.findOne({ doctor: doctorId, date });
  const doctor = await Doctor.findById(doctorId);
  const avgTime = doctor ? doctor.averageConsultationTime : 12;
  const docStatus = doctor ? doctor.status : 'Available';

  if (!queue) {
    queue = await Queue.create({
      doctor: doctorId,
      department: departmentId,
      hospital: hospitalId,
      date,
      currentToken: 0,
      activeQueue: [],
      averageConsultationTime: avgTime,
      doctorStatus: docStatus,
      status: 'Active'
    });
  }
  return queue;
}

exports.createAppointment = async (req, res, next) => {
  try {
    const { doctorId, departmentId, hospitalId, date, slotTime, symptoms } = req.body;

    if (!doctorId || !date || !slotTime) {
      return res.status(400).json({ success: false, message: 'Doctor, date, and slot time are required' });
    }

    let patient = await Patient.findOne({ user: req.user._id });
    if (!patient) {
      patient = await Patient.create({ user: req.user._id });
    }

    const doctor = await Doctor.findById(doctorId).populate('department hospital');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const deptId = departmentId || doctor.department._id;
    const hospId = hospitalId || doctor.hospital._id;

    // Determine token number based on existing appointments for this doctor on this date
    const appointmentCount = await Appointment.countDocuments({ doctor: doctorId, date });
    const tokenNumber = appointmentCount + 1;

    // Enqueue in live Queue
    const queue = await getOrCreateDoctorQueue(doctorId, deptId, hospId, date);

    // Patients currently waiting ahead in this queue
    const waitingAhead = queue.activeQueue.filter(p => p.status === 'Waiting').length;

    // Calculate prediction
    const prediction = QueuePredictor.predictWaitTime({
      patientsAhead: waitingAhead,
      averageConsultationTime: queue.averageConsultationTime || doctor.averageConsultationTime,
      doctorStatus: queue.doctorStatus || doctor.status,
      currentQueueLength: queue.activeQueue.length
    });

    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: hospId,
      department: deptId,
      date,
      slotTime,
      tokenNumber,
      symptoms: symptoms || 'General Checkup',
      status: 'In Queue',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes
    });

    // Add to active queue
    queue.activeQueue.push({
      appointment: appointment._id,
      patient: patient._id,
      patientName: req.user.name,
      tokenNumber,
      status: 'Waiting',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes
    });

    // Recalculate all queue positions and wait times
    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      queue.doctorStatus
    );
    queue.lastUpdated = new Date();
    await queue.save();

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('doctor department hospital');

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment: populatedAppointment,
      prediction
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user._id });
    if (!patient) {
      return res.json({ success: true, appointments: [] });
    }

    const appointments = await Appointment.find({ patient: patient._id })
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name email' }
      })
      .populate('department hospital')
      .sort({ createdAt: -1 });

    // Sync live queue status for each active appointment
    const enrichedAppointments = await Promise.all(
      appointments.map(async (apt) => {
        const aptObj = apt.toObject();
        if (['Booked', 'In Queue', 'With Doctor'].includes(apt.status)) {
          const queue = await Queue.findOne({ doctor: apt.doctor._id, date: apt.date });
          if (queue) {
            const queueEntry = queue.activeQueue.find(
              q => q.appointment && q.appointment.toString() === apt._id.toString()
            );
            if (queueEntry) {
              aptObj.queuePosition = queueEntry.queuePosition;
              aptObj.estimatedWaitMinutes = queueEntry.estimatedWaitMinutes;
              aptObj.currentToken = queue.currentToken;
              aptObj.doctorStatus = queue.doctorStatus;
            }
          }
        }
        return aptObj;
      })
    );

    res.json({
      success: true,
      appointments: enrichedAppointments
    });
  } catch (err) {
    next(err);
  }
};

exports.getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' }
      })
      .populate('department hospital patient');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const queue = await Queue.findOne({ doctor: appointment.doctor._id, date: appointment.date });
    let liveQueueInfo = null;

    if (queue) {
      const activeEntry = queue.activeQueue.find(
        q => q.appointment && q.appointment.toString() === appointment._id.toString()
      );
      const waitingAhead = queue.activeQueue.filter(
        q => q.status === 'Waiting' && q.tokenNumber < appointment.tokenNumber
      ).length;

      liveQueueInfo = {
        currentToken: queue.currentToken,
        currentPatient: queue.currentPatient,
        doctorStatus: queue.doctorStatus,
        patientsAhead: waitingAhead,
        queuePosition: activeEntry ? activeEntry.queuePosition : waitingAhead + 1,
        estimatedWaitMinutes: activeEntry ? activeEntry.estimatedWaitMinutes : waitingAhead * queue.averageConsultationTime,
        activeQueue: queue.activeQueue
      };
    }

    res.json({
      success: true,
      appointment,
      liveQueueInfo
    });
  } catch (err) {
    next(err);
  }
};

exports.rescheduleAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newDate, newSlotTime } = req.body;

    if (!newDate || !newSlotTime) {
      return res.status(400).json({ success: false, message: 'New date and new slot time are required' });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const previousDate = appointment.date;
    const previousSlot = appointment.slotTime;

    // Remove from previous date queue
    const oldQueue = await Queue.findOne({ doctor: appointment.doctor, date: previousDate });
    if (oldQueue) {
      oldQueue.activeQueue = oldQueue.activeQueue.filter(
        q => q.appointment && q.appointment.toString() !== appointment._id.toString()
      );
      oldQueue.activeQueue = QueuePredictor.recalculateQueuePositions(
        oldQueue.activeQueue,
        oldQueue.averageConsultationTime,
        oldQueue.doctorStatus
      );
      await oldQueue.save();
    }

    // Add to new date queue
    const doctor = await Doctor.findById(appointment.doctor);
    const newQueue = await getOrCreateDoctorQueue(appointment.doctor, appointment.department, appointment.hospital, newDate);

    const newAppointmentCount = await Appointment.countDocuments({ doctor: appointment.doctor, date: newDate });
    const newTokenNumber = newAppointmentCount + 1;
    const waitingAhead = newQueue.activeQueue.filter(p => p.status === 'Waiting').length;

    const prediction = QueuePredictor.predictWaitTime({
      patientsAhead: waitingAhead,
      averageConsultationTime: newQueue.averageConsultationTime || doctor.averageConsultationTime,
      doctorStatus: newQueue.doctorStatus || doctor.status
    });

    appointment.date = newDate;
    appointment.slotTime = newSlotTime;
    appointment.tokenNumber = newTokenNumber;
    appointment.status = 'Rescheduled';
    appointment.queuePosition = waitingAhead + 1;
    appointment.estimatedWaitMinutes = prediction.estimatedMinutes;
    appointment.rescheduledFrom = {
      previousDate,
      previousSlot,
      rescheduledAt: new Date()
    };
    await appointment.save();

    newQueue.activeQueue.push({
      appointment: appointment._id,
      patient: appointment.patient,
      patientName: req.user.name,
      tokenNumber: newTokenNumber,
      status: 'Waiting',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes
    });

    newQueue.activeQueue = QueuePredictor.recalculateQueuePositions(
      newQueue.activeQueue,
      newQueue.averageConsultationTime,
      newQueue.doctorStatus
    );
    await newQueue.save();

    const updated = await Appointment.findById(appointment._id).populate('doctor department hospital');

    res.json({
      success: true,
      message: 'Appointment rescheduled successfully',
      appointment: updated,
      newQueuePosition: waitingAhead + 1,
      estimatedWaitMinutes: prediction.estimatedMinutes
    });
  } catch (err) {
    next(err);
  }
};

exports.cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointment.status = 'Cancelled';
    await appointment.save();

    // Remove or mark cancelled in active queue
    const queue = await Queue.findOne({ doctor: appointment.doctor, date: appointment.date });
    if (queue) {
      queue.activeQueue = queue.activeQueue.filter(
        q => q.appointment && q.appointment.toString() !== appointment._id.toString()
      );
      queue.activeQueue = QueuePredictor.recalculateQueuePositions(
        queue.activeQueue,
        queue.averageConsultationTime,
        queue.doctorStatus
      );
      await queue.save();
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Batch book appointments across multiple departments (e.g. from AI report test extraction)
 */
exports.bookMultipleAppointments = async (req, res, next) => {
  try {
    const { departmentsToBook, preferredDate, symptoms } = req.body;
    // departmentsToBook: Array of { departmentName, tests, preferredSlot }

    if (!departmentsToBook || !Array.isArray(departmentsToBook) || departmentsToBook.length === 0) {
      return res.status(400).json({ success: false, message: 'No departments provided for booking' });
    }

    let patient = await Patient.findOne({ user: req.user._id });
    if (!patient) {
      patient = await Patient.create({ user: req.user._id });
    }

    const bookingDate = preferredDate || new Date().toISOString().split('T')[0];
    const createdAppointments = [];

    for (const item of departmentsToBook) {
      // Find department
      let dept = await Department.findOne({
        name: { $regex: new RegExp(item.departmentName, 'i') }
      }).populate('hospital');

      if (!dept) {
        dept = await Department.findOne(); // Fallback to any active department
      }

      // Find an available doctor in this department
      let doctor = await Doctor.findOne({ department: dept._id });
      if (!doctor) {
        doctor = await Doctor.findOne();
      }

      const hospId = dept.hospital ? dept.hospital._id : doctor.hospital;
      const count = await Appointment.countDocuments({ doctor: doctor._id, date: bookingDate });
      const tokenNumber = count + 1;

      const slot = item.preferredSlot || '10:00 AM';
      const testsSummary = item.tests && item.tests.length > 0 ? `Diagnostic Tests: ${item.tests.join(', ')}` : symptoms || 'Laboratory Investigation';

      const appointment = await Appointment.create({
        patient: patient._id,
        doctor: doctor._id,
        hospital: hospId,
        department: dept._id,
        date: bookingDate,
        slotTime: slot,
        tokenNumber,
        symptoms: testsSummary,
        status: 'In Queue',
        queuePosition: tokenNumber,
        estimatedWaitMinutes: tokenNumber * (doctor.averageConsultationTime || 12)
      });

      // Synchronize with Queue
      const queue = await getOrCreateDoctorQueue(doctor._id, dept._id, hospId, bookingDate);
      queue.activeQueue.push({
        appointment: appointment._id,
        patient: patient._id,
        patientName: req.user.name,
        tokenNumber,
        status: 'Waiting',
        queuePosition: queue.activeQueue.length + 1,
        estimatedWaitMinutes: (queue.activeQueue.length + 1) * queue.averageConsultationTime
      });
      queue.activeQueue = QueuePredictor.recalculateQueuePositions(
        queue.activeQueue,
        queue.averageConsultationTime,
        queue.doctorStatus
      );
      await queue.save();

      const populated = await Appointment.findById(appointment._id).populate('doctor department hospital');
      createdAppointments.push(populated);
    }

    res.status(201).json({
      success: true,
      message: `Successfully booked ${createdAppointments.length} department appointments!`,
      appointments: createdAppointments
    });
  } catch (err) {
    next(err);
  }
};
