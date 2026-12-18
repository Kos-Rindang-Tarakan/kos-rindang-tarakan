export interface ApiValidationIssue {
  field: string
  issue: string
}

export interface ApiErrorData {
  code?: string
  details?: ApiValidationIssue[]
}

export interface BetterAuthErrorPayload {
  message?: string
  code?: string
}

export interface HealthDatabaseStatus {
  status: 'up' | 'down' | (string & {})
  latencyMs: number
}

export interface HealthCheckData {
  status: 'ok' | (string & {})
  uptime: number
  timestamp: string
  database: HealthDatabaseStatus
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export class ApiRequestError extends Error {
  status: number
  code?: string
  details: ApiValidationIssue[]

  constructor(
    message: string,
    status: number,
    code?: string,
    details: ApiValidationIssue[] = [],
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
    this.details = details
  }
}
