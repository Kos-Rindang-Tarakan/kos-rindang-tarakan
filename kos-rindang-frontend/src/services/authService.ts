import { axiosClient } from '../api/axiosClient.ts'
import mockAuthData from '../mocks/auth.json'
import { ApiRequestError } from '../types/api.ts'
import type {
  AuthSession,
  AuthSessionResponse,
  AuthUser,
  LoginPayload,
  SignInResponse,
  SignOutResponse,
} from '../types/auth.ts'
import {
  USE_MOCK,
  readMockAuthUser,
  simulateLatency,
  writeMockAuthUser,
} from './mockHelper.ts'

function buildMockSession(user: AuthUser): AuthSession {
  const now = new Date()
  const expires = new Date(now.getTime() + 7 * 24 * 3600000)
  return {
    id: `sess_mock_${user.id.slice(0, 8)}`,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    userId: user.id,
    expiresAt: expires.toISOString(),
    token: `mock_token_${user.id.slice(0, 12)}`,
    ipAddress: '127.0.0.1',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
  }
}

export async function login(payload: LoginPayload): Promise<SignInResponse> {
  const cleanPayload: LoginPayload = {
    email: payload.email.trim(),
    password: payload.password,
  }

  if (USE_MOCK) {
    await simulateLatency(320)
    const email = cleanPayload.email.toLowerCase()
    const password = cleanPayload.password

    if (!email || !email.includes('@')) {
      throw new ApiRequestError('Invalid email', 400, 'INVALID_EMAIL')
    }

    if (!password) {
      throw new ApiRequestError(
        '[body.password] Invalid input: expected string, received undefined',
        400,
        'VALIDATION_ERROR',
      )
    }

    const matchedUser = (mockAuthData.users as AuthUser[]).find(
      (item) => item.email.toLowerCase() === email,
    )

    if (!matchedUser || password !== mockAuthData.demoPassword) {
      throw new ApiRequestError(
        'Invalid email or password',
        401,
        'INVALID_EMAIL_OR_PASSWORD',
      )
    }

    writeMockAuthUser(matchedUser)
    const mockSession = buildMockSession(matchedUser)
    return {
      redirect: false,
      token: mockSession.token,
      user: matchedUser,
    }
  }

  const response = await axiosClient.post<SignInResponse>(
    '/auth/sign-in/email',
    cleanPayload,
  )
  return response.data
}

export async function getSession(): Promise<AuthSessionResponse | null> {
  if (USE_MOCK) {
    await simulateLatency(120)
    const activeUser = readMockAuthUser()
    if (!activeUser) return null
    return {
      session: buildMockSession(activeUser),
      user: activeUser,
    }
  }

  const response = await axiosClient.get<AuthSessionResponse | null>(
    '/auth/get-session',
  )
  if (!response.data || !response.data.user) {
    return null
  }
  return response.data
}

export async function logout(): Promise<SignOutResponse> {
  if (USE_MOCK) {
    await simulateLatency(180)
    writeMockAuthUser(null)
    return { success: true }
  }

  const response = await axiosClient.post<SignOutResponse>('/auth/sign-out', {})
  return response.data
}
