const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'mediqueue_dev_super_secret_jwt_key_2026', {
    expiresIn: '7d'
  });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'patient', phone, age, gender, bloodGroup } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone: phone || ''
    });

    let profile = null;
    if (role === 'patient') {
      profile = await Patient.create({
        user: user._id,
        age: age ? Number(age) : 30,
        gender: gender || 'Other',
        bloodGroup: bloodGroup || 'O+',
        phone: phone || ''
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      },
      profile
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    let profile = null;
    if (user.role === 'patient') {
      profile = await Patient.findOne({ user: user._id });
    } else if (user.role === 'doctor') {
      profile = await Doctor.findOne({ user: user._id }).populate('department hospital');
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      },
      profile
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    let profile = null;

    if (user.role === 'patient') {
      profile = await Patient.findOne({ user: user._id });
    } else if (user.role === 'doctor') {
      profile = await Doctor.findOne({ user: user._id }).populate('department hospital');
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      },
      profile
    });
  } catch (err) {
    next(err);
  }
};

exports.getDemoAccounts = async (req, res, next) => {
  try {
    const patients = await User.find({ role: 'patient' }).limit(2).select('name email role');
    const doctors = await User.find({ role: 'doctor' }).limit(2).select('name email role');
    const admins = await User.find({ role: 'admin' }).limit(1).select('name email role');

    res.json({
      success: true,
      demoAccounts: {
        patient: patients[0] ? { email: patients[0].email, password: 'password123', name: patients[0].name } : { email: 'patient@mediqueue.test', password: 'password123', name: 'John Doe (Demo Patient)' },
        doctor: doctors[0] ? { email: doctors[0].email, password: 'password123', name: doctors[0].name } : { email: 'dr.smith@mediqueue.test', password: 'password123', name: 'Dr. Sarah Smith (Demo Doctor)' },
        admin: admins[0] ? { email: admins[0].email, password: 'password123', name: admins[0].name } : { email: 'admin@mediqueue.test', password: 'password123', name: 'Metro Hospital Admin' }
      }
    });
  } catch (err) {
    next(err);
  }
};
