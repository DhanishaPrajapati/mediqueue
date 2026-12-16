const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const Patient = require('../models/Patient');
const Department = require('../models/Department');
const QueuePredictor = require('../services/queuePredictorService');

exports.getHospitalStats = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const totalPatients = await Patient.countDocuments();
    const todayAppointments = await Appointment.countDocuments({ date: today });
    const activeQueuesCount = await Queue.countDocuments({ date: today, status: 'Active' });
    const activeDoctorsCount = await Doctor.countDocuments({ status: { $in: ['Available', 'Busy'] } });

    // Calculate overall average waiting time
    const queuesToday = await Queue.find({ date: today });
    let totalWaitMins = 0;
    let waitingPatientsCount = 0;

    queuesToday.forEach(q => {
      q.activeQueue.forEach(item => {
        if (item.status === 'Waiting') {
          totalWaitMins += item.estimatedWaitMinutes || 0;
          waitingPatientsCount += 1;
        }
      });
    });

    const averageWaitingTime = waitingPatientsCount > 0
      ? Math.round(totalWaitMins / waitingPatientsCount)
      : 18; // Default realistic benchmark

    res.json({
      success: true,
      stats: {
        totalPatients,
        todayAppointments,
        activeQueues: activeQueuesCount,
        averageWaitingTime,
        doctorsActive: activeDoctorsCount
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllQueues = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const queues = await Queue.find({ date })
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email' },
          { path: 'department', select: 'name' }
        ]
      })
      .populate('department hospital');

    res.json({
      success: true,
      date,
      queues
    });
  } catch (err) {
    next(err);
  }
};

exports.addPatientToQueue = async (req, res, next) => {
  try {
    const { doctorId, patientName, phone, symptoms = 'Walk-in Consultation' } = req.body;
    const today = new Date().toISOString().split('T')[0];

    if (!doctorId || !patientName) {
      return res.status(400).json({ success: false, message: 'Doctor and patient name are required' });
    }

    const doctor = await Doctor.findById(doctorId).populate('department hospital');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    let user = await User.findOne({ name: patientName });
    let patient = null;

    if (!user) {
      const email = `walkin_${Date.now()}@mediqueue.local`;
      user = await User.create({
        name: patientName,
        email,
        password: 'temporaryWalkinPassword',
        role: 'patient',
        phone: phone || ''
      });
      patient = await Patient.create({ user: user._id, phone: phone || '' });
    } else {
      patient = await Patient.findOne({ user: user._id });
      if (!patient) {
        patient = await Patient.create({ user: user._id, phone: phone || '' });
      }
    }

    let queue = await Queue.findOne({ doctor: doctor._id, date: today });
    if (!queue) {
      queue = await Queue.create({
        doctor: doctor._id,
        department: doctor.department._id,
        hospital: doctor.hospital._id,
        date: today,
        currentToken: 0,
        activeQueue: [],
        averageConsultationTime: doctor.averageConsultationTime,
        doctorStatus: doctor.status
      });
    }

    const appointmentCount = await Appointment.countDocuments({ doctor: doctor._id, date: today });
    const tokenNumber = appointmentCount + 1;
    const waitingAhead = queue.activeQueue.filter(p => p.status === 'Waiting').length;

    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: doctor.hospital._id,
      department: doctor.department._id,
      date: today,
      slotTime: 'Walk-in / Immediate',
      tokenNumber,
      symptoms,
      status: 'In Queue',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: waitingAhead * queue.averageConsultationTime
    });

    queue.activeQueue.push({
      appointment: appointment._id,
      patient: patient._id,
      patientName,
      tokenNumber,
      status: 'Waiting',
      queuePosition: waitingAhead + 1,
      estimatedWaitMinutes: waitingAhead * queue.averageConsultationTime
    });

    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      queue.doctorStatus
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.status(201).json({
      success: true,
      message: `Added ${patientName} to queue with Token #${tokenNumber}`,
      tokenNumber,
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.removePatientFromQueue = async (req, res, next) => {
  try {
    const { doctorId, tokenNumber } = req.body;
    const today = new Date().toISOString().split('T')[0];

    const queue = await Queue.findOne({ doctor: doctorId, date: today });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const removedItem = queue.activeQueue.find(p => p.tokenNumber === Number(tokenNumber));
    if (removedItem && removedItem.appointment) {
      await Appointment.findByIdAndUpdate(removedItem.appointment, { status: 'Cancelled' });
    }

    queue.activeQueue = queue.activeQueue.filter(p => p.tokenNumber !== Number(tokenNumber));
    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      queue.doctorStatus
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: `Token #${tokenNumber} removed from queue`,
      queue
    });
  } catch (err) {
    next(err);
  }
};

exports.updateEstimatedWaitTime = async (req, res, next) => {
  try {
    const { doctorId, averageConsultationTime, doctorStatus } = req.body;
    const today = new Date().toISOString().split('T')[0];

    const queue = await Queue.findOne({ doctor: doctorId, date: today });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    if (averageConsultationTime) {
      queue.averageConsultationTime = Number(averageConsultationTime);
      await Doctor.findByIdAndUpdate(doctorId, { averageConsultationTime: Number(averageConsultationTime) });
    }

    if (doctorStatus) {
      queue.doctorStatus = doctorStatus;
      await Doctor.findByIdAndUpdate(doctorId, { status: doctorStatus });
    }

    queue.activeQueue = QueuePredictor.recalculateQueuePositions(
      queue.activeQueue,
      queue.averageConsultationTime,
      queue.doctorStatus
    );
    queue.lastUpdated = new Date();
    await queue.save();

    res.json({
      success: true,
      message: 'Queue configuration and wait times updated',
      queue
    });
  } catch (err) {
    next(err);
  }
};
