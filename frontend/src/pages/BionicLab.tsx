import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'

interface ProgressStage {
  stage: string
  progress: number
  status: 'completed' | 'in-progress' | 'planned'
  startedAt: string
  completedAt: string | null
}

interface DexterityMetric {
  metric: string
  value: number
  target: number
  unit: string
}

interface HandProgress {
  overallProgress: number
  stages: ProgressStage[]
  dexterityMatrix: DexterityMetric[]
}

interface HandRequestItem {
  requestId: string
  patientCode: string
  handSize: string
  region: string
  country: string
  color: string
  status: 'pending' | 'approved' | 'in-production' | 'completed'
  requestedAt: string
  etaDate: string
}

interface HandRequestSummary {
  total: number
  pending: number
  approved: number
  inProduction: number
  completed: number
}

interface HandRequest {
  summary: HandRequestSummary
  queue: HandRequestItem[]
}

interface WorkingModule {
  module: string
  health: number
  state: 'stable' | 'attention'
  tempCelsius: number
  uptimeHours: number
}

interface ActivityItem {
  title: string
  description: string
  loggedAt: string
}

interface Telemetry {
  gripForceNewton: number
  reactionLatencyMs: number
  batteryEfficiencyPct: number
  activeSessionHours: number
}

interface HandWorking {
  averageModuleHealth: number
  healthyModules: number
  totalModules: number
  modules: WorkingModule[]
  activityFeed: ActivityItem[]
  telemetry: Telemetry
}

interface DashboardMeta {
  title: string
  description: string
  generatedAt: string
  dataMode: string
}

interface DashboardData {
  meta: DashboardMeta
  handProgress: HandProgress
  handRequest: HandRequest
  handWorking: HandWorking
}

const statusClass = (status: string) => {
  if (status === 'completed' || status === 'approved' || status === 'stable') return 'ok'
  if (status === 'in-progress' || status === 'in-production') return 'active'
  if (status === 'attention' || status === 'pending') return 'pending'
  return 'idle'
}

const BionicLab: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<DashboardData | null>(null)

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true)
      try {
        const response = await axios.get(`${API_BASE_URL}/api/bionic-arm/dashboard`)
        setData(response.data.data)
        setError('')
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load bionic arm dashboard.')
      } finally {
        setLoading(false)
      }
    }

    void fetchDashboard()
  }, [])

  const stageCompletedCount = useMemo(() => {
    if (!data) return 0
    return data.handProgress.stages.filter((item) => item.status === 'completed').length
  }, [data])

  if (loading) {
    return (
      <div className="bionic-lab-page">
        <div className="container">
          <div className="loading-container">
            <div className="loading"></div>
            <p>Connecting to bionic lab modules...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="bionic-lab-page">
        <div className="container">
          <div className="bionic-block">
            <h1>Bionic Lab</h1>
            <p>{error || 'No dashboard data available.'}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bionic-lab-page">
      <div className="container">
        <div className="bionic-lab-hero">
          <p className="bionic-kicker">Bionic Arm Connect</p>
          <h1>{data.meta.title}</h1>
          <p>{data.meta.description}</p>
          <p className="bionic-generated">
            Static Mode: {data.meta.dataMode} | Updated: {new Date(data.meta.generatedAt).toLocaleString()}
          </p>
        </div>

        <div className="bionic-quick-grid">
          <div className="bionic-quick-card">
            <p>Overall Progress</p>
            <strong>{data.handProgress.overallProgress}%</strong>
            <span>{stageCompletedCount} stages completed</span>
          </div>
          <div className="bionic-quick-card">
            <p>Hand Requests</p>
            <strong>{data.handRequest.summary.total}</strong>
            <span>{data.handRequest.summary.pending} pending approvals</span>
          </div>
          <div className="bionic-quick-card">
            <p>Working Health</p>
            <strong>{data.handWorking.averageModuleHealth}%</strong>
            <span>{data.handWorking.healthyModules}/{data.handWorking.totalModules} modules healthy</span>
          </div>
          <div className="bionic-quick-card">
            <p>Reaction Latency</p>
            <strong>{data.handWorking.telemetry.reactionLatencyMs} ms</strong>
            <span>Current neural response</span>
          </div>
        </div>

        <section className="bionic-block">
          <div className="bionic-section-header">
            <h2>Hand Progress</h2>
            <span className="bionic-badge">Development Flow</span>
          </div>

          <div className="bionic-progress-layout">
            <div className="bionic-progress-stages">
              {data.handProgress.stages.map((stage) => (
                <article key={stage.stage} className="bionic-stage-card">
                  <div className="bionic-stage-head">
                    <h3>{stage.stage}</h3>
                    <span className={`bionic-status ${statusClass(stage.status)}`}>{stage.status}</span>
                  </div>
                  <div className="bionic-stage-bar">
                    <div style={{ width: `${stage.progress}%` }}></div>
                  </div>
                  <div className="bionic-stage-meta">
                    <span>{stage.progress}%</span>
                    <span>Started: {new Date(stage.startedAt).toLocaleDateString()}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="bionic-dexterity-card">
              <h3>Dexterity Matrix</h3>
              {data.handProgress.dexterityMatrix.map((row) => (
                <div key={row.metric} className="bionic-dexterity-row">
                  <div>
                    <p>{row.metric}</p>
                    <small>Target: {row.target}{row.unit}</small>
                  </div>
                  <div className="bionic-dexterity-meter">
                    <div style={{ width: `${Math.min(100, (row.value / row.target) * 100)}%` }}></div>
                  </div>
                  <strong>{row.value}{row.unit}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bionic-block">
          <div className="bionic-section-header">
            <h2>Hand Request Queue</h2>
            <span className="bionic-badge">Request Pipeline</span>
          </div>

          <div className="bionic-request-summary">
            <div><p>Total</p><strong>{data.handRequest.summary.total}</strong></div>
            <div><p>Pending</p><strong>{data.handRequest.summary.pending}</strong></div>
            <div><p>Approved</p><strong>{data.handRequest.summary.approved}</strong></div>
            <div><p>In Production</p><strong>{data.handRequest.summary.inProduction}</strong></div>
            <div><p>Completed</p><strong>{data.handRequest.summary.completed}</strong></div>
          </div>

          <div className="bionic-table-wrap">
            <table className="bionic-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Patient</th>
                  <th>Specs</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Requested</th>
                  <th>ETA</th>
                </tr>
              </thead>
              <tbody>
                {data.handRequest.queue.map((request) => (
                  <tr key={request.requestId}>
                    <td>{request.requestId}</td>
                    <td>{request.patientCode}</td>
                    <td>{`${request.handSize} / ${request.color}`}</td>
                    <td>{`${request.region}, ${request.country}`}</td>
                    <td><span className={`bionic-status ${statusClass(request.status)}`}>{request.status}</span></td>
                    <td>{new Date(request.requestedAt).toLocaleDateString()}</td>
                    <td>{request.etaDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bionic-block">
          <div className="bionic-section-header">
            <h2>Hand Working</h2>
            <span className="bionic-badge">Live Mechanical Health</span>
          </div>

          <div className="bionic-working-grid">
            <div className="bionic-working-modules">
              {data.handWorking.modules.map((module) => (
                <article key={module.module} className="bionic-module-card">
                  <div className="bionic-module-head">
                    <h3>{module.module}</h3>
                    <span className={`bionic-status ${statusClass(module.state)}`}>{module.state}</span>
                  </div>
                  <div className="bionic-stage-bar">
                    <div style={{ width: `${module.health}%` }}></div>
                  </div>
                  <div className="bionic-module-meta">
                    <span>Health: {module.health}%</span>
                    <span>Temp: {module.tempCelsius}C</span>
                    <span>Uptime: {module.uptimeHours}h</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="bionic-working-side">
              <div className="bionic-telemetry-grid">
                <div><p>Grip Force</p><strong>{data.handWorking.telemetry.gripForceNewton} N</strong></div>
                <div><p>Latency</p><strong>{data.handWorking.telemetry.reactionLatencyMs} ms</strong></div>
                <div><p>Battery</p><strong>{data.handWorking.telemetry.batteryEfficiencyPct}%</strong></div>
                <div><p>Session</p><strong>{data.handWorking.telemetry.activeSessionHours} h</strong></div>
              </div>

              <div className="bionic-activity-feed">
                <h3>Activity Feed</h3>
                {data.handWorking.activityFeed.map((item) => (
                  <article key={item.title} className="bionic-feed-item">
                    <p>{item.title}</p>
                    <small>{item.description}</small>
                    <span>{new Date(item.loggedAt).toLocaleString()}</span>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default BionicLab
