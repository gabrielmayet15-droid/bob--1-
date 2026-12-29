import { getHealthPayload, SECURITY_HEADERS } from '../server/chat.ts';

export async function GET(): Promise<Response> {
  return Response.json(getHealthPayload(), {
    status: 200,
    headers: SECURITY_HEADERS,
  });
}
