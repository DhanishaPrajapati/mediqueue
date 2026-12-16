export interface QueuePrediction {
  estimatedMinutes: number;
  formattedWaitTime: string;
  patientsAhead: number;
  averageConsultationTime: number;
  doctorStatus: string;
  statusModifierMinutes: number;
  currentQueueLength: number;
  algorithmVersion: string;
}

export interface QueuePatientEntry {
  appointmentId: string;
  patientId: string;
  patientName: string;
  tokenNumber: number;
  status: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  consultationStartTime: string;
  consultationEndTime: string;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return 'Immediate / Next';
  if (minutes < 60) return `${minutes} mins`;
  const hrs = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  if (remainingMins === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr${hrs > 1 ? 's' : ''} ${remainingMins} mins`;
}

export function predictWaitTime(
  patientsAhead: number,
  averageConsultationTime: number,
  doctorStatus: string,
  currentQueueLength: number
): QueuePrediction {
  const validPatientsAhead = Math.max(0, Number(patientsAhead) || 0);
  const validAvgTime = Math.max(5, Number(averageConsultationTime) || 12);
  const estimatedWaitMinutes = validPatientsAhead * validAvgTime;

  let statusModifierMinutes = 0;
  if (doctorStatus === 'On Break') {
    statusModifierMinutes = 15;
  } else if (doctorStatus === 'Busy') {
    statusModifierMinutes = 5;
  }

  const totalEstimatedWaitMinutes = Math.max(0, estimatedWaitMinutes + statusModifierMinutes);

  return {
    estimatedMinutes: totalEstimatedWaitMinutes,
    formattedWaitTime: formatMinutes(totalEstimatedWaitMinutes),
    patientsAhead: validPatientsAhead,
    averageConsultationTime: validAvgTime,
    doctorStatus: doctorStatus || 'Available',
    statusModifierMinutes,
    currentQueueLength: currentQueueLength || validPatientsAhead,
    algorithmVersion: 'v1.0-linear-heuristic'
  };
}

export function recalculateQueuePositions(
  activeQueue: QueuePatientEntry[],
  averageConsultationTime: number,
  doctorStatus: string
): QueuePatientEntry[] {
  let waitingIndex = 0;

  return activeQueue.map((item) => {
    if (
      item.status === 'Completed' ||
      item.status === 'Skipped' ||
      item.status === 'Cancelled' ||
      item.status === 'With Doctor'
    ) {
      return {
        ...item,
        queuePosition: 0,
        estimatedWaitMinutes: 0
      };
    }

    const positionAhead = waitingIndex;
    waitingIndex += 1;

    const prediction = predictWaitTime(
      positionAhead,
      averageConsultationTime,
      doctorStatus,
      activeQueue.length
    );

    return {
      ...item,
      queuePosition: waitingIndex,
      estimatedWaitMinutes: prediction.estimatedMinutes
    };
  });
}
