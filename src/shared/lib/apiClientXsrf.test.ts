import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { apiClient } from './apiClient';

const configWith = (headers: Record<string, string>) =>
  ({ headers: AxiosHeaders.from(headers) }) as InternalAxiosRequestConfig;

describe('XSRF header handling', () => {
  const decide = apiClient.defaults.withXSRFToken as (config: InternalAxiosRequestConfig) => boolean | undefined;

  it('keeps an explicit token instead of overwriting it from document.cookie', () => {
    expect(decide(configWith({ 'X-XSRF-TOKEN': 'from-server' }))).toBe(false);
    expect(decide(configWith({ 'x-xsrf-token': 'from-server' }))).toBe(false);
  });

  it("leaves requests without a token to axios's same-origin cookie fallback", () => {
    expect(decide(configWith({}))).toBeUndefined();
  });

  it('applies to bare axios calls too (refresh, CSRF retry)', () => {
    expect(axios.defaults.withXSRFToken).toBe(apiClient.defaults.withXSRFToken);
  });
});
