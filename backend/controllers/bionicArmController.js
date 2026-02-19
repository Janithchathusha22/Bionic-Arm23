const { asyncHandler } = require('../middleware/errorHandler');

const STATIC_PROGRESS_STAGES = [
  {
    stage: 'Biomechanics Blueprint',
    progress: 100,
    status: 'completed',
    startedAt: '2026-01-05T09:00:00.000Z',
    completedAt: '2026-01-12T17:00:00.000Z'
  },
  {
    stage: 'Servo + Sensor Integration',
    progress: 92,
    status: 'in-progress',
    startedAt: '2026-01-14T08:30:00.000Z',
    completedAt: null
  },
  {
    stage: 'Neural Grip Calibration',
    progress: 74,
    status: 'in-progress',
    startedAt: '2026-01-21T10:00:00.000Z',
    completedAt: null
  },
  {
    stage: 'Field Reliability Trials',
    progress: 28,
    status: 'planned',
    startedAt: '2026-02-20T09:30:00.000Z',
    completedAt: null
  }
];

const STATIC_DEXTERITY_MATRIX = [
  { metric: 'Pinch Grip Accuracy', value: 88, target: 95, unit: '%' },
  { metric: 'Finger Response Time', value: 126, target: 100, unit: 'ms' },
  { metric: 'Wrist Rotation Precision', value: 91, target: 96, unit: '%' },
  { metric: 'Adaptive Pressure Control', value: 84, target: 93, unit: '%' }
];

const STATIC_HAND_REQUESTS = [
  {
    requestId: 'HR-2026-311',
    patientCode: 'PT-AX14',
    handSize: 'Medium',
    region: 'North America',
    country: 'United States',
    color: 'Black',
    status: 'approved',
    requestedAt: '2026-02-10T12:20:00.000Z',
    etaDate: '2026-03-04'
  },
  {
    requestId: 'HR-2026-309',
    patientCode: 'PT-BN77',
    handSize: 'Large',
    region: 'Europe',
    country: 'Germany',
    color: 'Silver',
    status: 'pending',
    requestedAt: '2026-02-11T08:45:00.000Z',
    etaDate: '2026-03-10'
  },
  {
    requestId: 'HR-2026-305',
    patientCode: 'PT-CQ55',
    handSize: 'Small',
    region: 'Asia Pacific',
    country: 'India',
    color: 'Blue',
    status: 'in-production',
    requestedAt: '2026-02-08T16:30:00.000Z',
    etaDate: '2026-03-01'
  },
  {
    requestId: 'HR-2026-301',
    patientCode: 'PT-DL09',
    handSize: 'Extra Large',
    region: 'Middle East',
    country: 'United Arab Emirates',
    color: 'White',
    status: 'completed',
    requestedAt: '2026-02-05T10:15:00.000Z',
    etaDate: '2026-02-27'
  }
];

const STATIC_WORKING_MODULES = [
  {
    module: 'Thumb Servo Cluster',
    health: 96,
    state: 'stable',
    tempCelsius: 33,
    uptimeHours: 482
  },
  {
    module: 'Tactile Sensor Mesh',
    health: 89,
    state: 'stable',
    tempCelsius: 29,
    uptimeHours: 477
  },
  {
    module: 'Wrist Rotation Gearbox',
    health: 82,
    state: 'attention',
    tempCelsius: 41,
    uptimeHours: 468
  },
  {
    module: 'Power Distribution Unit',
    health: 93,
    state: 'stable',
    tempCelsius: 31,
    uptimeHours: 490
  }
];

const STATIC_ACTIVITY_FEED = [
  {
    title: 'Fine-grip rehearsal completed',
    description: 'Micro-bead pickup cycle passed 48/50 repetitions.',
    loggedAt: '2026-02-16T15:12:00.000Z'
  },
  {
    title: 'Battery balancing checkpoint',
    description: 'Charge discharge variance reduced to 1.8%.',
    loggedAt: '2026-02-16T12:40:00.000Z'
  },
  {
    title: 'Actuator stress sweep',
    description: 'Torque threshold validated at 94% confidence.',
    loggedAt: '2026-02-16T09:05:00.000Z'
  }
];

const countByStatus = (items) => {
  return items.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
};

// @desc    Get static bionic-arm dashboard data
// @route   GET /api/bionic-arm/dashboard
// @access  Public
const getBionicArmDashboard = asyncHandler(async (req, res) => {
  const averageProgress = Math.round(
    STATIC_PROGRESS_STAGES.reduce((total, stage) => total + stage.progress, 0) / STATIC_PROGRESS_STAGES.length
  );

  const healthyModules = STATIC_WORKING_MODULES.filter((module) => module.health >= 85).length;
  const averageModuleHealth = Math.round(
    STATIC_WORKING_MODULES.reduce((total, module) => total + module.health, 0) / STATIC_WORKING_MODULES.length
  );

  const requestSummary = countByStatus(STATIC_HAND_REQUESTS);

  res.json({
    success: true,
    data: {
      meta: {
        title: 'Bionic Arm Live Studio',
        description: 'Static development dashboard for progress, requests, and arm working health.',
        generatedAt: new Date().toISOString(),
        dataMode: 'static-dev'
      },
      handProgress: {
        overallProgress: averageProgress,
        stages: STATIC_PROGRESS_STAGES,
        dexterityMatrix: STATIC_DEXTERITY_MATRIX
      },
      handRequest: {
        summary: {
          total: STATIC_HAND_REQUESTS.length,
          pending: requestSummary.pending || 0,
          approved: requestSummary.approved || 0,
          inProduction: requestSummary['in-production'] || 0,
          completed: requestSummary.completed || 0
        },
        queue: STATIC_HAND_REQUESTS
      },
      handWorking: {
        averageModuleHealth,
        healthyModules,
        totalModules: STATIC_WORKING_MODULES.length,
        modules: STATIC_WORKING_MODULES,
        activityFeed: STATIC_ACTIVITY_FEED,
        telemetry: {
          gripForceNewton: 117,
          reactionLatencyMs: 126,
          batteryEfficiencyPct: 91,
          activeSessionHours: 18.4
        }
      }
    }
  });
});

module.exports = {
  getBionicArmDashboard
};
