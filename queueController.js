const Queue = require('../models/Queue');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const QueuePredictor = require('../services/queuePredictorService');

exports.getLiveQueueForDoctor = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const date = req.query.date || new Date().toISOString().split('T')[0];

    const doctor = await Doctor.findById(doctorId).populate('user department hospital');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    let queue = await Queue.findOne({ doctor: doctorId, date });
    if (!queue) {
      queue = await Queue.create({
        doctor: doctorId,
        department: doctor.department._id,
        hospital: doctor.hospital._id,
        date,
        currentToken: 0,
        activeQueue: [],
        averageConsultationTime: doctor.averageConsultationTime,
        doctorStatus: doctor.status,
        status: 'Active'
      });
    }

    res.json({
      success: true,
      queue,
      doctor
    });
  } catch (err) {
    next(err);
  }
};

exports.simulateQueueAdvance = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const date = req.body.date || new Date().toISOString().split('T')[0];

    const queue = await Queue.findOne({ doctor: doctorId, date });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'No active queue found for this doctor today' });
    }

    // Step 1: If there was a current patient with doctor, mark as Completed
    const currentWithDoctorIndex = queue.activeQueue.findIndex(p => p.status === 'With Doctor');
    if (currentWithDoctorIndex !== -1) {
      queue.activeQueue[currentWithDoctorIndex].status = 'Completed';
      queue.activeQueue[currentWithDoctorIndex].consultationEndTime = new Date();
      if (queue.activeQueue[currentWithDoctorIndex].appointment) {
        await Appointment.findByIdAndUpdate(queue.activeQueue[currentWithDoctorIndex].appointment, {
          status: 'Completed'
        });
      }
    }

    // Step 2: Find next patient waiting
    const nextWaitingIndex = queue.activeQueue.findIndex(p => p.status === 'Waiting');
    if (nextWaitingIndex !== -1) {
      const nextPatient = queue.activeQueue[nextWaitingIndex];
      nextPatient.status = 'With Doctor';
      nextPatient.consultationStartTime = new Date();
      queue.currentToken = nextPatient.tokenNumber;
      queue.currentPatient = {
        appointmentId: nextPatient.appointment,
        patientName: nextPatient.patientName,
        tokenNumber: nextPatient.tokenNumber
      };

      if (nextPatient.appointment) {
        await Appointment.findByIdAndUpdate(nextPatient.appointment, {
          status: 'With Doctor'
        });
      }
    } else {
      // No more patients waiting
      queue.currentPatient = {
        appointmentId: null,
        patientName: 'Queue Cleared - No Patients Waiting',
        tokenNumber: queue.currentToken
      };
    }

    // Step 3: Recalculate positions and wait times
    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      queue.doctorStatus
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: 'Queue successfully advanced!',
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyQueueStatus = async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const appointment = await Appointment.findById(appointmentId)
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' }
      })
      .populate('department hospital');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const queue = await Queue.findOne({ doctor: appointment.doctor._id, date: appointment.date });
    if (!queue) {
      return res.json({
        success: true,
        appointment,
        queueStatus: {
          doctorName: appointment.doctor.user ? appointment.doctor.user.name : 'Attending Physician',
          departmentName: appointment.department.name,
          currentToken: 0,
          currentPatient: 'Queue not started yet',
          patientsAhead: 0,
          estimatedWaitMinutes: appointment.estimatedWaitMinutes || 15,
          appointmentStatus: appointment.status,
          doctorStatus: 'Available',
          visualNodes: []
        }
      });
    }

    const activeList = queue.activeQueue || [];
    const myEntry = activeList.find(
      q => q.appointment && q.appointment.toString() === appointment._id.toString()
    );

    const patientsAheadList = activeList.filter(
      q => q.status === 'Waiting' && q.tokenNumber < appointment.tokenNumber
    );
    const patientsAhead = patientsAheadList.length;

    const currentPatientName = queue.currentPatient && queue.currentPatient.patientName
      ? `${queue.currentPatient.patientName} (Token #${queue.currentPatient.tokenNumber})`
      : 'None (Next called soon)';

    // Build visual queue nodes: [ Doctor, Patient 1, Patient 2, ..., You, ... ]
    const visualNodes = [
      {
        id: 'doctor',
        label: `Dr. ${appointment.doctor.user ? appointment.doctor.user.name : 'Doctor'}`,
        role: 'Consulting Room',
        status: queue.doctorStatus,
        isDoctor: true
      }
    ];

    if (queue.currentPatient && queue.currentPatient.tokenNumber > 0) {
      visualNodes.push({
        id: 'current-patient',
        label: queue.currentPatient.patientName,
        token: queue.currentPatient.tokenNumber,
        status: 'In Consultation',
        isCurrent: true
      });
    }

    patientsAheadList.slice(0, 4).forEach((p, idx) => {
      visualNodes.push({
        id: `ahead-${idx}`,
        label: p.patientName,
        token: p.tokenNumber,
        status: 'Waiting Ahead',
        isAhead: true
      });
    });

    visualNodes.push({
      id: 'you',
      label: 'You',
      token: appointment.tokenNumber,
      status: myEntry ? myEntry.status : appointment.status,
      isUser: true,
      estimatedWaitMinutes: myEntry ? myEntry.estimatedWaitMinutes : patientsAhead * queue.averageConsultationTime
    });

    const prediction = QueuePredictor.predictWaitTime({
      patientsAhead,
      averageConsultationTime: queue.averageConsultationTime,
      doctorStatus: queue.doctorStatus,
      currentQueueLength: activeList.length
    });

    res.json({
      success: true,
      appointment,
      queueStatus: {
        doctorName: appointment.doctor.user ? appointment.doctor.user.name : 'Attending Physician',
        departmentName: appointment.department.name,
        hospitalName: appointment.hospital.name,
        roomNumber: appointment.doctor.roomNumber,
        currentToken: queue.currentToken,
        currentPatient: currentPatientName,
        patientsAhead,
        estimatedWaitMinutes: prediction.estimatedMinutes,
        formattedWaitTime: prediction.formattedWaitTime,
        appointmentStatus: myEntry ? myEntry.status : appointment.status,
        doctorStatus: queue.doctorStatus,
        queuePosition: myEntry ? myEntry.queuePosition : patientsAhead + 1,
        visualNodes,
        prediction
      }
    });
  } catch (err) {
    next(err);
  }
};
