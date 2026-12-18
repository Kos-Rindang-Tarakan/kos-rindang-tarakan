import { axiosClient } from '../../api/axiosClient.ts'
import type { AdminTicket, ResolveTicketResult } from '../../types/admin.ts'
import { ApiRequestError, type ApiResponse } from '../../types/api.ts'
import {
  USE_MOCK,
  readMockAdminTickets,
  simulateLatency,
  writeMockAdminTickets,
} from '../mockHelper.ts'

export async function getAdminTickets(): Promise<AdminTicket[]> {
  if (USE_MOCK) {
    await simulateLatency(200)
    return readMockAdminTickets()
  }

  const response = await axiosClient.get<ApiResponse<AdminTicket[]>>(
    '/admin/tickets',
  )
  return response.data.data
}

export async function resolveAdminTicket(
  ticketId: string,
): Promise<ResolveTicketResult> {
  if (USE_MOCK) {
    await simulateLatency(240)
    const tickets = readMockAdminTickets()
    const index = tickets.findIndex((item) => item.id === ticketId)
    if (index === -1) {
      throw new ApiRequestError(
        'Tiket keluhan tidak ditemukan',
        404,
        'TICKET_NOT_FOUND',
      )
    }

    if (tickets[index].status === 'RESOLVED') {
      throw new ApiRequestError(
        'Tiket keluhan sudah diselesaikan sebelumnya.',
        409,
        'TICKET_ALREADY_RESOLVED',
      )
    }

    tickets[index] = {
      ...tickets[index],
      status: 'RESOLVED',
      resolved_at: new Date().toISOString(),
    }
    writeMockAdminTickets(tickets)

    return { id: ticketId, status: 'RESOLVED' }
  }

  const response = await axiosClient.patch<ApiResponse<ResolveTicketResult>>(
    `/admin/tickets/${encodeURIComponent(ticketId)}/resolve`,
  )
  return response.data.data
}
