const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

exports.getHospitals = async (req, res, next) => {
  try {
    const hospitals = await Hospital.find().sort({ name: 1 });
    res.json({ success: true, hospitals });
  } catch (err) {
    next(err);
  }
};

exports.getDepartments = async (req, res, next) => {
  try {
    const { hospitalId } = req.query;
    const filter = hospitalId ? { hospital: hospitalId } : {};
    const departments = await Department.find(filter).populate('hospital').sort({ name: 1 });
    res.json({ success: true, departments });
  } catch (err) {
    next(err);
  }
};

exports.searchDoctors = async (req, res, next) => {
  try {
    const { search, department, hospital, date } = req.query;

    let doctorFilter = {};

    if (department && department !== 'all') {
      doctorFilter.department = department;
    }

    if (hospital && hospital !== 'all') {
      doctorFilter.hospital = hospital;
    }

    let doctors = await Doctor.find(doctorFilter)
      .populate({
        path: 'user',
        select: 'name email phone'
      })
      .populate('department hospital');

    if (search && search.trim() !== '') {
      const q = search.toLowerCase();
      doctors = doctors.filter(doc => {
        const docName = doc.user ? doc.user.name.toLowerCase() : '';
        const spec = doc.specialization.toLowerCase();
        const deptName = doc.department ? doc.department.name.toLowerCase() : '';
        const hospName = doc.hospital ? doc.hospital.name.toLowerCase() : '';
        return docName.includes(q) || spec.includes(q) || deptName.includes(q) || hospName.includes(q);
      });
    }

    // Calculate slot availability for date if provided
    const targetDate = date || new Date().toISOString().split('T')[0];
    const doctorsWithAvailability = await Promise.all(
      doctors.map(async (doc) => {
        const bookedCount = await Appointment.countDocuments({
          doctor: doc._id,
          date: targetDate,
          status: { $nin: ['Cancelled', 'Skipped'] }
        });

        const totalSlots = doc.slots ? doc.slots.length : 12;
        const availableSlotsCount = Math.max(0, totalSlots - bookedCount);

        return {
          ...doc.toObject(),
          availableSlotsCount,
          targetDate
        };
      })
    );

    res.json({
      success: true,
      count: doctorsWithAvailability.length,
      doctors: doctorsWithAvailability
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('department hospital');

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    res.json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
};
