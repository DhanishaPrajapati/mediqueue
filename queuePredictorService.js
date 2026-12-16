/**
 * MediQueue Wait-Time Prediction Engine
 * Modular service designed for easy substitution with ML models
 */

class QueuePredictorService {
  /**
   * Predict estimated waiting time for a patient in queue
   * @param {Object} params
   * @param {number} params.patientsAhead - Number of active patients ahead in line
   * @param {number} params.averageConsultationTime - Doctor's average minutes per patient (default 12-15)
   * @param {string} params.doctorStatus - 'Available' | 'Busy' | 'On Break'
   * @param {number} [params.currentQueueLength] - Total active patients in queue
   * @returns {Object} Calculated wait time prediction and metadata
   */
  static predictWaitTime({
    patientsAhead = 0,
    averageConsultationTime = 12,
    doctorStatus = 'Available',
    currentQueueLength = 0
  }) {
    const validPatientsAhead = Math.max(0, Number(patientsAhead) || 0);
    const validAvgTime = Math.max(5, Number(averageConsultationTime) || 12);
    
    // Core Formula: Patients Ahead × Average Consultation Time
    let estimatedWaitMinutes = validPatientsAhead * validAvgTime;

    // Doctor status adjustment modifiers
    let statusModifierMinutes = 0;
    if (doctorStatus === 'On Break') {
      statusModifierMinutes = 15; // Doctor is currently on a break
    } else if (doctorStatus === 'Busy') {
      statusModifierMinutes = 5; // Doctor is handling a critical or extended consultation
    }

    const totalEstimatedWaitMinutes = Math.max(0, estimatedWaitMinutes + statusModifierMinutes);

    return {
      estimatedMinutes: totalEstimatedWaitMinutes,
      formattedWaitTime: this.formatMinutes(totalEstimatedWaitMinutes),
      patientsAhead: validPatientsAhead,
      averageConsultationTime: validAvgTime,
      doctorStatus,
      statusModifierMinutes,
      currentQueueLength: currentQueueLength || validPatientsAhead,
      algorithmVersion: 'v1.0-linear-heuristic',
      mlReady: true
    };
  }

  /**
   * Recalculate wait times for all patients in an active queue array
   * @param {Array} activeQueue - Array of queue patient objects
   * @param {number} averageConsultationTime - In minutes
   * @param {string} doctorStatus - Doctor's current status
   * @returns {Array} Updated activeQueue with revised estimatedWaitMinutes and queuePosition
   */
  static recalculateQueuePositions(activeQueue = [], averageConsultationTime = 12, doctorStatus = 'Available') {
    let waitingIndex = 0;

    return activeQueue.map((item) => {
      if (item.status === 'Completed' || item.status === 'Skipped' || item.status === 'Cancelled') {
        return {
          ...item,
          queuePosition: 0,
          estimatedWaitMinutes: 0
        };
      }

      if (item.status === 'With Doctor') {
        return {
          ...item,
          queuePosition: 0,
          estimatedWaitMinutes: 0
        };
      }

      // Waiting patients
      const positionAhead = waitingIndex;
      waitingIndex += 1;

      const prediction = this.predictWaitTime({
        patientsAhead: positionAhead,
        averageConsultationTime,
        doctorStatus
      });

      return {
        ...item,
        queuePosition: waitingIndex, // 1st waiting is position 1
        estimatedWaitMinutes: prediction.estimatedMinutes
      };
    });
  }

  /**
   * Format minutes to human readable string (e.g., '45 mins', '1 hr 15 mins')
   */
  static formatMinutes(minutes) {
    if (minutes <= 0) return 'Immediate / Next';
    if (minutes < 60) return `${minutes} mins`;
    const hrs = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    if (remainingMins === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
    return `${hrs} hr${hrs > 1 ? 's' : ''} ${remainingMins} mins`;
  }
}

module.exports = QueuePredictorService;
