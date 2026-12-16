import fs from 'fs';
import path from 'path';
import { predictWaitTime, recalculateQueuePositions, QueuePatientEntry } from './queuePredictor';

export interface HospitalRecord {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  emergencyContact: string;
  rating: number;
}

export interface DepartmentRecord {
  id: string;
  name: string;
  code: string;
  floor: string;
  description: string;
  hospitalId: string;
}

export interface DoctorRecord {
  id: string;
  name: string;
  email: string;
  hospitalId: string;
  hospitalName: string;
  departmentId: string;
  departmentName: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  roomNumber: string;
  averageConsultationTime: number;
  consultationFee: number;
  status: string;
  rating: number;
  slots: string[];
}

export interface PatientRecord {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
  bloodGroup: string;
  phone: string;
}

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  departmentId: string;
  departmentName: string;
  date: string;
  slotTime: string;
  tokenNumber: number;
  symptoms: string;
  status: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  createdAt: string;
}

export interface QueueRecord {
  id: string;
  doctorId: string;
  doctorName: string;
  departmentName: string;
  hospitalName: string;
  date: string;
  currentToken: number;
  currentPatientName: string;
  averageConsultationTime: number;
  doctorStatus: string;
  status: string;
  activeQueue: QueuePatientEntry[];
  lastUpdated: string;
}

export interface ClinicalDatabaseState {
  hospitals: HospitalRecord[];
  departments: DepartmentRecord[];
  doctors: DoctorRecord[];
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  queues: QueueRecord[];
}

const DATA_DIR = path.resolve(__dirname, '../../data');
const STATE_FILE = path.join(DATA_DIR, 'clinical-state.json');

export function todayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

function createInitialSeedState(): ClinicalDatabaseState {
  const today = todayIsoDate();

  const hospitals: HospitalRecord[] = [
    {
      id: 'hosp-metro',
      name: 'Metropolis Health & Diagnostic Center',
      city: 'Metropolis',
      address: '450 Healthcare Ave, Metro City',
      phone: '+1 (555) 012-3456',
      emergencyContact: '+1 (555) 019-9999',
      rating: 4.9
    },
    {
      id: 'hosp-apex',
      name: 'Apex Super Specialty Hospital',
      city: 'Metropolis',
      address: '88 Grand Medical Plaza',
      phone: '+1 (555) 018-7890',
      emergencyContact: '+1 (555) 019-8888',
      rating: 4.8
    }
  ];

  const departments: DepartmentRecord[] = [
    { id: 'dept-path', name: 'Pathology', code: 'PATH', floor: '1st Floor - Wing A', description: 'Diagnostic blood counts, clinical pathology, biopsies, and urine routine.', hospitalId: 'hosp-metro' },
    { id: 'dept-biochem', name: 'Biochemistry', code: 'BIOCHEM', floor: '1st Floor - Wing B', description: 'Metabolic profiles, lipid panels, liver & renal function assessments.', hospitalId: 'hosp-metro' },
    { id: 'dept-endo', name: 'Endocrinology', code: 'ENDO', floor: '2nd Floor - Wing C', description: 'Thyroid function, diabetic care, hormonal evaluations.', hospitalId: 'hosp-metro' },
    { id: 'dept-cardio', name: 'Cardiology', code: 'CARDIO', floor: '3rd Floor - Heart Center', description: 'ECG, echocardiography, cardiac stress testing, preventive cardiology.', hospitalId: 'hosp-metro' },
    { id: 'dept-rad', name: 'Radiology', code: 'RAD', floor: 'Basement Level 1', description: 'Digital X-Rays, Ultrasound scans, CT, and MRI diagnostics.', hospitalId: 'hosp-metro' },
    { id: 'dept-genmed', name: 'General Medicine', code: 'GENMED', floor: 'Ground Floor', description: 'Primary consultations, preventative wellness, physical checkups.', hospitalId: 'hosp-metro' }
  ];

  const defaultSlots = [
    '09:00 AM', '09:20 AM', '09:40 AM',
    '10:00 AM', '10:20 AM', '10:40 AM',
    '11:00 AM', '11:20 AM', '11:40 AM',
    '02:00 PM', '02:20 PM', '02:40 PM',
    '03:00 PM', '03:20 PM', '03:40 PM',
    '04:00 PM'
  ];

  const doctors: DoctorRecord[] = [
    {
      id: 'doc-smith',
      name: 'Dr. Sarah Smith',
      email: 'dr.smith@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-path',
      departmentName: 'Pathology',
      specialization: 'Clinical Pathologist & Hematologist',
      qualification: 'MBBS, MD (Pathology)',
      experienceYears: 12,
      roomNumber: 'Room 102 (Pathology Lab)',
      averageConsultationTime: 10,
      consultationFee: 40,
      status: 'Available',
      rating: 4.9,
      slots: defaultSlots
    },
    {
      id: 'doc-reed',
      name: 'Dr. Alan Reed',
      email: 'dr.reed@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-biochem',
      departmentName: 'Biochemistry',
      specialization: 'Biochemical Pathologist & Metabolic Consultant',
      qualification: 'MBBS, MD (Biochemistry)',
      experienceYears: 9,
      roomNumber: 'Room 105',
      averageConsultationTime: 12,
      consultationFee: 45,
      status: 'Available',
      rating: 4.8,
      slots: defaultSlots
    },
    {
      id: 'doc-rostova',
      name: 'Dr. Elena Rostova',
      email: 'dr.rostova@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-endo',
      departmentName: 'Endocrinology',
      specialization: 'Consultant Endocrinologist & Diabetologist',
      qualification: 'MBBS, MD, DM (Endocrinology)',
      experienceYears: 14,
      roomNumber: 'Room 204',
      averageConsultationTime: 15,
      consultationFee: 65,
      status: 'Available',
      rating: 4.9,
      slots: defaultSlots
    },
    {
      id: 'doc-vance',
      name: 'Dr. Marcus Vance',
      email: 'dr.vance@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-cardio',
      departmentName: 'Cardiology',
      specialization: 'Senior Interventional Cardiologist',
      qualification: 'MBBS, MD, DM (Cardiology)',
      experienceYears: 16,
      roomNumber: 'Room 301 (Cath Lab Block)',
      averageConsultationTime: 15,
      consultationFee: 75,
      status: 'Available',
      rating: 4.95,
      slots: defaultSlots
    },
    {
      id: 'doc-patel',
      name: 'Dr. Aisha Patel',
      email: 'dr.patel@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-rad',
      departmentName: 'Radiology',
      specialization: 'Consultant Radiologist',
      qualification: 'MBBS, DMRD, DNB (Radiodiagnosis)',
      experienceYears: 10,
      roomNumber: 'Room B-12',
      averageConsultationTime: 10,
      consultationFee: 50,
      status: 'Available',
      rating: 4.85,
      slots: defaultSlots
    },
    {
      id: 'doc-chen',
      name: 'Dr. David Chen',
      email: 'dr.chen@mediqueue.test',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-genmed',
      departmentName: 'General Medicine',
      specialization: 'Consultant Physician & Family Medicine',
      qualification: 'MBBS, MD (General Medicine)',
      experienceYears: 11,
      roomNumber: 'Room 101',
      averageConsultationTime: 12,
      consultationFee: 35,
      status: 'Available',
      rating: 4.8,
      slots: defaultSlots
    }
  ];

  const patients: PatientRecord[] = [
    { id: 'pat-john', name: 'John Doe', email: 'patient@mediqueue.test', age: 34, gender: 'Male', bloodGroup: 'O+', phone: '+1 (555) 800-1001' },
    { id: 'pat-emily', name: 'Emily Watson', email: 'emily@mediqueue.test', age: 28, gender: 'Female', bloodGroup: 'A+', phone: '+1 (555) 800-1002' },
    { id: 'pat-michael', name: 'Michael Brown', email: 'michael@mediqueue.test', age: 52, gender: 'Male', bloodGroup: 'B+', phone: '+1 (555) 800-1003' },
    { id: 'pat-sophia', name: 'Sophia Martinez', email: 'sophia@mediqueue.test', age: 41, gender: 'Female', bloodGroup: 'AB+', phone: '+1 (555) 800-1004' }
  ];

  const nowIso = new Date().toISOString();

  const appointments: AppointmentRecord[] = [
    {
      id: 'apt-1',
      patientId: 'pat-michael',
      patientName: 'Michael Brown',
      patientEmail: 'michael@mediqueue.test',
      doctorId: 'doc-smith',
      doctorName: 'Dr. Sarah Smith',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-path',
      departmentName: 'Pathology',
      date: today,
      slotTime: '09:00 AM',
      tokenNumber: 1,
      symptoms: 'Routine CBC and Blood Sugar monitoring',
      status: 'With Doctor',
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      createdAt: nowIso
    },
    {
      id: 'apt-2',
      patientId: 'pat-emily',
      patientName: 'Emily Watson',
      patientEmail: 'emily@mediqueue.test',
      doctorId: 'doc-smith',
      doctorName: 'Dr. Sarah Smith',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-path',
      departmentName: 'Pathology',
      date: today,
      slotTime: '09:20 AM',
      tokenNumber: 2,
      symptoms: 'Blood Platelet Count check',
      status: 'In Queue',
      queuePosition: 1,
      estimatedWaitMinutes: 10,
      createdAt: nowIso
    },
    {
      id: 'apt-3',
      patientId: 'pat-john',
      patientName: 'John Doe',
      patientEmail: 'patient@mediqueue.test',
      doctorId: 'doc-smith',
      doctorName: 'Dr. Sarah Smith',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-path',
      departmentName: 'Pathology',
      date: today,
      slotTime: '09:40 AM',
      tokenNumber: 3,
      symptoms: 'Complete Blood Count & Metabolic screening',
      status: 'In Queue',
      queuePosition: 2,
      estimatedWaitMinutes: 20,
      createdAt: nowIso
    },
    {
      id: 'apt-4',
      patientId: 'pat-sophia',
      patientName: 'Sophia Martinez',
      patientEmail: 'sophia@mediqueue.test',
      doctorId: 'doc-smith',
      doctorName: 'Dr. Sarah Smith',
      hospitalId: 'hosp-metro',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      departmentId: 'dept-path',
      departmentName: 'Pathology',
      date: today,
      slotTime: '10:00 AM',
      tokenNumber: 4,
      symptoms: 'Hemoglobin evaluation',
      status: 'In Queue',
      queuePosition: 3,
      estimatedWaitMinutes: 30,
      createdAt: nowIso
    }
  ];

  const activeQueue: QueuePatientEntry[] = [
    {
      appointmentId: 'apt-1',
      patientId: 'pat-michael',
      patientName: 'Michael Brown',
      tokenNumber: 1,
      status: 'With Doctor',
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      consultationStartTime: nowIso,
      consultationEndTime: ''
    },
    {
      appointmentId: 'apt-2',
      patientId: 'pat-emily',
      patientName: 'Emily Watson',
      tokenNumber: 2,
      status: 'Waiting',
      queuePosition: 1,
      estimatedWaitMinutes: 10,
      consultationStartTime: '',
      consultationEndTime: ''
    },
    {
      appointmentId: 'apt-3',
      patientId: 'pat-john',
      patientName: 'John Doe',
      tokenNumber: 3,
      status: 'Waiting',
      queuePosition: 2,
      estimatedWaitMinutes: 20,
      consultationStartTime: '',
      consultationEndTime: ''
    },
    {
      appointmentId: 'apt-4',
      patientId: 'pat-sophia',
      patientName: 'Sophia Martinez',
      tokenNumber: 4,
      status: 'Waiting',
      queuePosition: 3,
      estimatedWaitMinutes: 30,
      consultationStartTime: '',
      consultationEndTime: ''
    }
  ];

  const queues: QueueRecord[] = [
    {
      id: 'queue-doc-smith-' + today,
      doctorId: 'doc-smith',
      doctorName: 'Dr. Sarah Smith',
      departmentName: 'Pathology',
      hospitalName: 'Metropolis Health & Diagnostic Center',
      date: today,
      currentToken: 1,
      currentPatientName: 'Michael Brown',
      averageConsultationTime: 10,
      doctorStatus: 'Available',
      status: 'Active',
      activeQueue,
      lastUpdated: nowIso
    }
  ];

  return { hospitals, departments, doctors, patients, appointments, queues };
}

export function loadState(): ClinicalDatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STATE_FILE)) {
    const initial = createInitialSeedState();
    fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(STATE_FILE, 'utf8');
  return JSON.parse(raw) as ClinicalDatabaseState;
}

export function saveState(state: ClinicalDatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export function findDoctorMatch(state: ClinicalDatabaseState, doctorIdOrName: string): DoctorRecord | undefined {
  const q = (doctorIdOrName || '').trim().toLowerCase();
  if (!q) return undefined;
  return state.doctors.find(
    (d) =>
      d.id.toLowerCase() === q ||
      d.name.toLowerCase() === q ||
      d.name.toLowerCase().includes(q) ||
      d.departmentName.toLowerCase() === q
  );
}

export function getOrCreateQueue(state: ClinicalDatabaseState, doctor: DoctorRecord, date: string): QueueRecord {
  let queue = state.queues.find((q) => q.doctorId === doctor.id && q.date === date);
  if (!queue) {
    queue = {
      id: `queue-${doctor.id}-${date}`,
      doctorId: doctor.id,
      doctorName: doctor.name,
      departmentName: doctor.departmentName,
      hospitalName: doctor.hospitalName,
      date,
      currentToken: 0,
      currentPatientName: 'Queue ready',
      averageConsultationTime: doctor.averageConsultationTime,
      doctorStatus: doctor.status,
      status: 'Active',
      activeQueue: [],
      lastUpdated: new Date().toISOString()
    };
    state.queues.push(queue);
  }
  return queue;
}

export function syncAppointmentQueueFields(state: ClinicalDatabaseState, queue: QueueRecord): void {
  queue.activeQueue = recalculateQueuePositions(
    queue.activeQueue,
    queue.averageConsultationTime,
    queue.doctorStatus
  );
  queue.lastUpdated = new Date().toISOString();

  for (const entry of queue.activeQueue) {
    const apt = state.appointments.find((a) => a.id === entry.appointmentId);
    if (apt) {
      apt.queuePosition = entry.queuePosition;
      apt.estimatedWaitMinutes = entry.estimatedWaitMinutes;
      if (entry.status === 'With Doctor') apt.status = 'With Doctor';
      else if (entry.status === 'Completed') apt.status = 'Completed';
      else if (entry.status === 'Skipped') apt.status = 'Skipped';
      else if (entry.status === 'Cancelled') apt.status = 'Cancelled';
    }
  }
}

export function getOrCreatePatient(state: ClinicalDatabaseState, patientName: string, patientEmail: string): PatientRecord {
  const emailNorm = (patientEmail || '').trim().toLowerCase();
  const nameNorm = (patientName || '').trim().toLowerCase();
  let patient = state.patients.find(
    (p) =>
      (emailNorm && p.email.toLowerCase() === emailNorm) ||
      (nameNorm && p.name.toLowerCase() === nameNorm)
  );
  if (!patient) {
    patient = {
      id: `pat-${Date.now()}`,
      name: patientName.trim() || 'Walk-in Patient',
      email: emailNorm || `patient_${Date.now()}@mediqueue.local`,
      age: 30,
      gender: 'Unspecified',
      bloodGroup: 'Unknown',
      phone: '+1 (555) 800-0000'
    };
    state.patients.push(patient);
  }
  return patient;
}

export function computeWaitSummary(patientsAhead: number, avgMins: number, doctorStatus: string, queueLen: number) {
  return predictWaitTime(patientsAhead, avgMins, doctorStatus, queueLen);
}
