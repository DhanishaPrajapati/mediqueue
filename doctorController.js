const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const QueuePredictor = require('../services/queuePredictorService');

exports.getMyProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id })
      .populate('user department hospital');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }
    res.json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
};

exports.getTodayAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const date = req.query.date || new Date().toISOString().split('T')[0];
    const appointments = await Appointment.find({ doctor: doctor._id, date })
      .populate('patient department')
      .populate({
        path: 'patient',
        populate: { path: 'user', select: 'name email phone' }
      })
      .sort({ tokenNumber: 1 });

    res.json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorQueue = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const date = req.query.date || new Date().toISOString().split('T')[0];
    let queue = await Queue.findOne({ doctor: doctor._id, date });

    if (!queue) {
      queue = await Queue.create({
        doctor: doctor._id,
        department: doctor.department,
        hospital: doctor.hospital,
        date,
        currentToken: 0,
        activeQueue: [],
        averageConsultationTime: doctor.averageConsultationTime,
        doctorStatus: doctor.status
      });
    }

    res.json({
      success: true,
      queue,
      doctorStatus: doctor.status,
      averageConsultationTime: doctor.averageConsultationTime
    });
  } catch (err) {
    next(err);
  }
};

exports.callNextPatient = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const date = req.body.date || new Date().toISOString().split('T')[0];
    const queue = await Queue.findOne({ doctor: doctor._id, date });

    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    // Mark previous 'With Doctor' patient as completed if doctor calls next directly
    const currentActiveIndex = queue.activeQueue.findIndex(p => p.status === 'With Doctor');
    if (currentActiveIndex !== -1) {
      queue.activeQueue[currentActiveIndex].status = 'Completed';
      queue.activeQueue[currentActiveIndex].consultationEndTime = new Date();
      if (queue.activeQueue[currentActiveIndex].appointment) {
        await Appointment.findByIdAndUpdate(queue.activeQueue[currentActiveIndex].appointment, {
          status: 'Completed'
        });
      }
    }

    // Find next waiting patient
    const nextWaitingIndex = queue.activeQueue.findIndex(p => p.status === 'Waiting');
    if (nextWaitingIndex === -1) {
      queue.currentPatient = {
        appointmentId: null,
        patientName: 'No Waiting Patients',
        tokenNumber: queue.currentToken
      };
      await queue.save();
      return res.json({
        success: true,
        message: 'No more waiting patients in queue',
        queue
      });
    }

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

    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      doctor.status
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: `Called Token #${nextPatient.tokenNumber}: ${nextPatient.patientName}`,
      currentPatient: queue.currentPatient,
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.markPatientCompleted = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const date = req.body.date || new Date().toISOString().split('T')[0];
    const queue = await Queue.findOne({ doctor: doctor._id, date });

    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const currentIdx = queue.activeQueue.findIndex(p => p.status === 'With Doctor');
    if (currentIdx !== -1) {
      const patient = queue.activeQueue[currentIdx];
      patient.status = 'Completed';
      patient.consultationEndTime = new Date();
      if (patient.appointment) {
        await Appointment.findByIdAndUpdate(patient.appointment, { status: 'Completed' });
      }
    }

    queue.currentPatient = {
      appointmentId: null,
      patientName: 'Ready for next patient',
      tokenNumber: queue.currentToken
    };

    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      doctor.status
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: 'Consultation marked completed',
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.markPatientSkipped = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const { tokenNumber, appointmentId, date = new Date().toISOString().split('T')[0] } = req.body;
    const queue = await Queue.findOne({ doctor: doctor._id, date });

    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    let targetIdx = -1;
    if (tokenNumber) {
      targetIdx = queue.activeQueue.findIndex(p => p.tokenNumber === Number(tokenNumber));
    } else if (appointmentId) {
      targetIdx = queue.activeQueue.findIndex(p => p.appointment && p.appointment.toString() === appointmentId);
    } else {
      targetIdx = queue.activeQueue.findIndex(p => p.status === 'With Doctor' || p.status === 'Waiting');
    }

    if (targetIdx !== -1) {
      const target = queue.activeQueue[targetIdx];
      target.status = 'Skipped';
      if (target.appointment) {
        await Appointment.findByIdAndUpdate(target.appointment, { status: 'Skipped' });
      }

      if (queue.currentPatient && queue.currentPatient.tokenNumber === target.tokenNumber) {
        queue.currentPatient = {
          appointmentId: null,
          patientName: 'Ready for next patient',
          tokenNumber: queue.currentToken
        };
      }
    }

    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      doctor.status
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: 'Patient marked as skipped/absent',
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.updateDoctorStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Available', 'Busy', 'On Break'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be Available, Busy, or On Break' });
    }

    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    doctor.status = status;
    await doctor.save();

    // Update today's queue
    const today = new Date().toISOString().split('T')[0];
    const queue = await Queue.findOne({ doctor: doctor._id, date: today });
    if (queue) {
      queue.doctorStatus = status;
      queue.activeQueue = QueuePredictor.recalculateQueuePositions(
        queue.activeQueue,
        queue.averageConsultationTime,
        status
      );
      queue.lastUpdated = new Date();
      await queue.save();
    }

    res.json({
      success: true,
      message: `Doctor status updated to ${status}`,
      status: doctor.status,
      queue
    });
  } catch (err) {
    next(err);
  }
};
