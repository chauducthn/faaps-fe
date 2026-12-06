import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { isMeetLinkRequired } from './useAppointmentMutations';

const httpError = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('isMeetLinkRequired', () => {
  it('recognises the 409 the backend sends when no Meet link could be created', () => {
    expect(isMeetLinkRequired(httpError(409, { code: 'CONFLICT', message: 'MEET_LINK_REQUIRED' }))).toBe(true);
  });

  it('ignores other conflicts and other statuses', () => {
    expect(isMeetLinkRequired(httpError(409, { code: 'CONFLICT', message: 'Slot is no longer available' }))).toBe(false);
    expect(isMeetLinkRequired(httpError(400, { message: 'MEET_LINK_REQUIRED' }))).toBe(false);
    expect(isMeetLinkRequired(new Error('MEET_LINK_REQUIRED'))).toBe(false);
  });
});
