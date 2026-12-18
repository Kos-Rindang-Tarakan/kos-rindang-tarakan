export type UserRole = 'ADMIN' | (string & {})

export interface AuthUser {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  createdAt: string
  updatedAt: string
  role: UserRole
}

export interface AuthSession {
  id: string
  createdAt: string
  updatedAt: string
  userId: string
  expiresAt: string
  token: string
  ipAddress: string | null
  userAgent: string | null
}

export interface LoginPayload {
  email: string
  password: string
}

export interface SignInResponse {
  redirect: boolean
  token: string
  user: AuthUser
}

export interface AuthSessionResponse {
  session: AuthSession
  user: AuthUser
}

export interface SignOutResponse {
  success: boolean
}
