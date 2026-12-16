const mongoose = require('mongoose');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const DetectedTest = require('../models/DetectedTest');
const QueuePredictor = require('../services/queuePredictorService');

async function seedDatabase() {
  console.log('[MediQueue Seed] Resetting and seeding database with realistic clinical data...');

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Patient.deleteMany({}),
    Doctor.deleteMany({}),
    Hospital.deleteMany({}),
    Department.deleteMany({}),
    Appointment.deleteMany({}),
    Queue.deleteMany({}),
    DetectedTest.deleteMany({})
  ]);

  // 1. Create Hospitals
  const hospitalMetro = await Hospital.create({
    name: 'Metropolis Health & Diagnostic Center',
    city: 'Metropolis',
    address: '450 Healthcare Ave, Metro City',
    phone: '+1 (555) 012-3456',
    emergencyContact: '+1 (555) 019-9999',
    rating: 4.9
  });

  const hospitalApex = await Hospital.create({
    name: 'Apex Super Specialty Hospital',
    city: 'Metropolis',
    address: '88 Grand Medical Plaza',
    phone: '+1 (555) 018-7890',
    emergencyContact: '+1 (555) 019-8888',
    rating: 4.8
  });

  // 2. Create Departments
  const deptData = [
    { name: 'Pathology', code: 'PATH', floor: '1st Floor - Wing A', description: 'Diagnostic blood counts, clinical pathology, biopsies, and urine routine.', hospital: hospitalMetro._id },
    { name: 'Biochemistry', code: 'BIOCHEM', floor: '1st Floor - Wing B', description: 'Metabolic profiles, lipid panels, liver & renal function assessments.', hospital: hospitalMetro._id },
    { name: 'Endocrinology', code: 'ENDO', floor: '2nd Floor - Wing C', description: 'Thyroid function, diabetic care, hormonal evaluations.', hospital: hospitalMetro._id },
    { name: 'Cardiology', code: 'CARDIO', floor: '3rd Floor - Heart Center', description: 'ECG, echocardiography, cardiac stress testing, preventive cardiology.', hospital: hospitalMetro._id },
    { name: 'Radiology', code: 'RAD', floor: 'Basement Level 1', description: 'Digital X-Rays, Ultrasound scans, CT, and MRI diagnostics.', hospital: hospitalMetro._id },
    { name: 'General Medicine', code: 'GENMED', floor: 'Ground Floor', description: 'Primary consultations, preventative wellness, physical checkups.', hospital: hospitalMetro._id }
  ];

  const createdDepartments = await Department.insertMany(deptData);
  const deptMap = {};
  createdDepartments.forEach(d => { deptMap[d.name] = d._id; });

  // 3. Create Admin User
  await User.create({
    name: 'Metro Hospital Administrator',
    email: 'admin@mediqueue.test',
    password: 'password123',
    role: 'admin',
    phone: '+1 (555) 900-0001'
  });

  // 4. Create Doctor Users & Doctor records
  const doctorsList = [
    {
      name: 'Dr. Sarah Smith',
      email: 'dr.smith@mediqueue.test',
      deptName: 'Pathology',
      specialization: 'Clinical Pathologist & Hematologist',
      qualification: 'MBBS, MD (Pathology)',
      experienceYears: 12,
      roomNumber: 'Room 102 (Pathology Lab)',
      averageConsultationTime: 10,
      consultationFee: 40,
      status: 'Available'
    },
    {
      name: 'Dr. Alan Reed',
      email: 'dr.reed@mediqueue.test',
      deptName: 'Biochemistry',
      specialization: 'Biochemical Pathologist & Metabolic Consultant',
      qualification: 'MBBS, MD (Biochemistry)',
      experienceYears: 9,
      roomNumber: 'Room 105',
      averageConsultationTime: 12,
      consultationFee: 45,
      status: 'Available'
    },
    {
      name: 'Dr. Elena Rostova',
      email: 'dr.rostova@mediqueue.test',
      deptName: 'Endocrinology',
      specialization: 'Consultant Endocrinologist & Diabetologist',
      qualification: 'MBBS, MD, DM (Endocrinology)',
      experienceYears: 14,
      roomNumber: 'Room 204',
      averageConsultationTime: 15,
      consultationFee: 65,
      status: 'Available'
    },
    {
      name: 'Dr. Marcus Vance',
      email: 'dr.vance@mediqueue.test',
      deptName: 'Cardiology',
      specialization: 'Senior Interventional Cardiologist',
      qualification: 'MBBS, MD, DM (Cardiology)',
      experienceYears: 16,
      roomNumber: 'Room 301 (Cath Lab Block)',
      averageConsultationTime: 15,
      consultationFee: 75,
      status: 'Available'
    },
    {
      name: 'Dr. Aisha Patel',
      email: 'dr.patel@mediqueue.test',
      deptName: 'Radiology',
      specialization: 'Consultant Radiologist',
      qualification: 'MBBS, DMRD, DNB (Radiodiagnosis)',
      experienceYears: 10,
      roomNumber: 'Room B-12',
      averageConsultationTime: 10,
      consultationFee: 50,
      status: 'Available'
    },
    {
      name: 'Dr. David Chen',
      email: 'dr.chen@mediqueue.test',
      deptName: 'General Medicine',
      specialization: 'Consultant Physician & Family Medicine',
      qualification: 'MBBS, MD (General Medicine)',
      experienceYears: 11,
      roomNumber: 'Room 101',
      averageConsultationTime: 12,
      consultationFee: 35,
      status: 'Available'
    }
  ];

  const createdDoctors = [];
  for (const d of doctorsList) {
    const user = await User.create({
      name: d.name,
      email: d.email,
      password: 'password123',
      role: 'doctor',
      phone: '+1 (555) 700-' + Math.floor(1000 + Math.random() * 9000)
    });

    const doc = await Doctor.create({
      user: user._id,
      hospital: hospitalMetro._id,
      department: deptMap[d.deptName],
      specialization: d.specialization,
      qualification: d.qualification,
      experienceYears: d.experienceYears,
      roomNumber: d.roomNumber,
      averageConsultationTime: d.averageConsultationTime,
      consultationFee: d.consultationFee,
      status: d.status
    });

    createdDoctors.push(doc);
  }

  // 5. Create Patient Users & Records
  const patientsList = [
    { name: 'John Doe', email: 'patient@mediqueue.test', age: 34, gender: 'Male', bloodGroup: 'O+' },
    { name: 'Emily Watson', email: 'emily@mediqueue.test', age: 28, gender: 'Female', bloodGroup: 'A+' },
    { name: 'Michael Brown', email: 'michael@mediqueue.test', age: 52, gender: 'Male', bloodGroup: 'B+' },
    { name: 'Sophia Martinez', email: 'sophia@mediqueue.test', age: 41, gender: 'Female', bloodGroup: 'AB+' }
  ];

  const createdPatients = [];
  for (const p of patientsList) {
    const user = await User.create({
      name: p.name,
      email: p.email,
      password: 'password123',
      role: 'patient',
      phone: '+1 (555) 800-' + Math.floor(1000 + Math.random() * 9000)
    });

    const pat = await Patient.create({
      user: user._id,
      age: p.age,
      gender: p.gender,
      bloodGroup: p.bloodGroup,
      phone: user.phone
    });

    createdPatients.push({ user, patient: pat });
  }

  // 6. Pre-populate Diagnostic Tests Dictionary
  const standardTests = [
    { testName: 'Complete Blood Count (CBC)', defaultDepartment: 'Pathology', aliases: ['cbc', 'complete blood count', 'hemogram'], category: 'Hematology', description: 'Measures RBC, WBC, Hemoglobin, Hematocrit and Platelet levels.' },
    { testName: 'Fasting Blood Glucose', defaultDepartment: 'Pathology', aliases: ['glucose', 'blood sugar', 'fbs'], category: 'Biochemical / Diabetes', description: 'Evaluates baseline plasma glucose concentration after fasting.' },
    { testName: 'Lipid Profile', defaultDepartment: 'Biochemistry', aliases: ['lipid panel', 'cholesterol', 'triglycerides'], category: 'Cardiovascular Risk', description: 'Assesses total cholesterol, HDL, LDL, VLDL and triglycerides.' },
    { testName: 'Thyroid Function Test (TSH)', defaultDepartment: 'Endocrinology', aliases: ['thyroid profile', 'tsh', 't3', 't4'], category: 'Endocrine Panel', description: 'Evaluates thyroid stimulating hormone activity for hypo/hyperthyroidism.' },
    { testName: 'Liver Function Test (LFT)', defaultDepartment: 'Biochemistry', aliases: ['lft', 'hepatic panel', 'sgot', 'sgpt', 'bilirubin'], category: 'Hepatic Function', description: 'Assesses liver enzyme levels and protein synthesis.' },
    { testName: 'Kidney Function Test (KFT)', defaultDepartment: 'Biochemistry', aliases: ['kft', 'renal panel', 'creatinine', 'urea'], category: 'Renal Function', description: 'Measures serum creatinine, blood urea nitrogen, and glomerular clearance.' },
    { testName: '12-Lead Electrocardiogram (ECG)', defaultDepartment: 'Cardiology', aliases: ['ecg', 'ekg', 'electrocardiogram'], category: 'Cardiac Diagnostics', description: 'Records electrical activity of the heart for arrhythmia and ischemia detection.' },
    { testName: 'Chest X-Ray PA View', defaultDepartment: 'Radiology', aliases: ['chest x-ray', 'cxr', 'radiograph'], category: 'Diagnostic Imaging', description: 'High-resolution thoracic radiography of lungs, airways, and cardiac silhouette.' }
  ];
  await DetectedTest.insertMany(standardTests);

  // 7. Create Today's Live Queue for Dr. Sarah Smith (Pathology)
  const today = new Date().toISOString().split('T')[0];
  const drSmith = createdDoctors[0]; // Dr. Sarah Smith

  // Appointments for Dr. Smith:
  // Michael Brown -> Token 1 (With Doctor)
  // Emily Watson  -> Token 2 (Waiting, ahead of John)
  // John Doe      -> Token 3 (Waiting - THIS IS THE DEMO PATIENT USER!)
  // Sophia Martinez -> Token 4 (Waiting, behind John)

  const apt1 = await Appointment.create({
    patient: createdPatients[2].patient._id, // Michael Brown
    doctor: drSmith._id,
    hospital: hospitalMetro._id,
    department: deptMap['Pathology'],
    date: today,
    slotTime: '09:00 AM',
    tokenNumber: 1,
    symptoms: 'Routine CBC and Blood Sugar monitoring',
    status: 'With Doctor',
    queuePosition: 0,
    estimatedWaitMinutes: 0
  });

  const apt2 = await Appointment.create({
    patient: createdPatients[1].patient._id, // Emily Watson
    doctor: drSmith._id,
    hospital: hospitalMetro._id,
    department: deptMap['Pathology'],
    date: today,
    slotTime: '09:20 AM',
    tokenNumber: 2,
    symptoms: 'Blood Platelet Count check',
    status: 'In Queue',
    queuePosition: 1,
    estimatedWaitMinutes: 10
  });

  const apt3 = await Appointment.create({
    patient: createdPatients[0].patient._id, // John Doe (Default demo login!)
    doctor: drSmith._id,
    hospital: hospitalMetro._id,
    department: deptMap['Pathology'],
    date: today,
    slotTime: '09:40 AM',
    tokenNumber: 3,
    symptoms: 'Complete Blood Count & Metabolic screening',
    status: 'In Queue',
    queuePosition: 2,
    estimatedWaitMinutes: 20
  });

  const apt4 = await Appointment.create({
    patient: createdPatients[3].patient._id, // Sophia Martinez
    doctor: drSmith._id,
    hospital: hospitalMetro._id,
    department: deptMap['Pathology'],
    date: today,
    slotTime: '10:00 AM',
    tokenNumber: 4,
    symptoms: 'Hemoglobin evaluation',
    status: 'In Queue',
    queuePosition: 3,
    estimatedWaitMinutes: 30
  });

  const activeQueueData = [
    {
      appointment: apt1._id,
      patient: createdPatients[2].patient._id,
      patientName: 'Michael Brown',
      tokenNumber: 1,
      status: 'With Doctor',
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      consultationStartTime: new Date()
    },
    {
      appointment: apt2._id,
      patient: createdPatients[1].patient._id,
      patientName: 'Emily Watson',
      tokenNumber: 2,
      status: 'Waiting',
      queuePosition: 1,
      estimatedWaitMinutes: 10
    },
    {
      appointment: apt3._id,
      patient: createdPatients[0].patient._id,
      patientName: 'John Doe',
      tokenNumber: 3,
      status: 'Waiting',
      queuePosition: 2,
      estimatedWaitMinutes: 20
    },
    {
      appointment: apt4._id,
      patient: createdPatients[3].patient._id,
      patientName: 'Sophia Martinez',
      tokenNumber: 4,
      status: 'Waiting',
      queuePosition: 3,
      estimatedWaitMinutes: 30
    }
  ];

  await Queue.create({
    doctor: drSmith._id,
    department: deptMap['Pathology'],
    hospital: hospitalMetro._id,
    date: today,
    currentToken: 1,
    currentPatient: {
      appointmentId: apt1._id,
      patientName: 'Michael Brown',
      tokenNumber: 1
    },
    activeQueue: activeQueueData,
    averageConsultationTime: drSmith.averageConsultationTime,
    doctorStatus: 'Available',
    status: 'Active'
  });

  console.log('[MediQueue Seed] Database seeded successfully!');
  console.log('Demo Patient: patient@mediqueue.test / password123 (John Doe - Token #3 with live queue!)');
  console.log('Demo Doctor:  dr.smith@mediqueue.test / password123 (Dr. Sarah Smith - Pathology)');
  console.log('Demo Admin:   admin@mediqueue.test / password123 (Metro Hospital Administrator)');
}

// Support running directly via `node src/seeds/seedData.js`
if (require.main === module) {
  const { connectDB, disconnectDB } = require('../config/db');
  require('dotenv').config();

  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[MediQueue Seed] Error:', err);
      process.exit(1);
    }
  })();
}

module.exports = seedDatabase;
