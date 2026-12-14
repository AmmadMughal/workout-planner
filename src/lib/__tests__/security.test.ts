import { describe, expect, it } from 'vitest';
import {
  accountIdForEmail, boundedFormNumber, csvCell, deleteAccountStorage,
  draftStorageKey, isValidAccountId, isValidEmail, isValidISODate,
  legacyAccountIdForEmail, parseStoredDraft, parseStoredState, parseStoredTimer,
  safeExportFilename, safeISODate, sanitizeAppState, timerStorageKey, toCSV,
  type KeyValueStorage,
} from '../security';
import { createFreshState, seedDemoState } from '../store';
import { contentSecurityPolicy, securityHeaders } from '../../../next.config';
import type { AppState } from '../types';

const roundTrip = (state: AppState) =>
  sanitizeAppState(JSON.parse(JSON.stringify(state)) as unknown, state.accountId, createFreshState(state.accountId, null));

describe('persisted-state compatibility', () => {
  it('round-trips the seeded demo state exactly', () => {
    const seeded = seedDemoState('demo');
    expect(roundTrip(seeded)).toEqual(JSON.parse(JSON.stringify(seeded)));
  });

  it('round-trips a fresh local profile exactly', () => {
    const fresh = createFreshState(accountIdForEmail('a+b@example.com'), 'a+b@example.com');
    expect(roundTrip(fresh)).toEqual(JSON.parse(JSON.stringify(fresh)));
  });

  it('round-trips every current record kind', () => {
    const s = seedDemoState('demo');
    s.overrides = { '2026-12-20': { movedLabel: 'Push A', movedPlanDayId: null, sourceDate: '2026-12-19', kind: 'move' } };
    s.pauses = [{ id: 'pause-1', fromDate: '2026-12-24', throughDate: '2026-12-26' }];
    s.foodLog = [{
      id: 'food-1', date: '2026-12-15', slot: 'lunch', sourcePlannedMealId: null,
      label: 'Daal and rice', recipeId: 'daal-and-rice', grams: null, servings: 1.5,
      nutrition: { kcal: 600, proteinG: 24, carbG: 80, fatG: 12 }, loggedAt: '2026-12-15T08:00:00.000Z',
    }];
    s.progressionDecisions = [{
      id: 'dec-1', exerciseSlug: 'dumbbell-bench-press', ruleVersion: 'v1', priorValue: '20',
      proposedValue: '22', status: 'kept', decidedAt: '2026-12-15T08:00:00.000Z', reason: 'Top of range twice.',
    }];
    s.discomfortFlags = { '2026-12-15': { 'dumbbell-bench-press': true, 'barbell-row': false } };
    s.weightLog = [{ date: '2026-12-15', kg: 70.2, note: 'Morning' }];
    s.sessions[0].memberNote = 'Felt strong';
    expect(roundTrip(s)).toEqual(JSON.parse(JSON.stringify(s)));
  });

  it('keeps a legacy local profile id and its data', () => {
    const legacy = legacyAccountIdForEmail('person@example.com');
    const s = createFreshState(legacy, 'person@example.com');
    s.onboarding.personalNote = 'Train before work';
    expect(roundTrip(s)?.onboarding.personalNote).toBe('Train before work');
  });
});

describe('persisted-state hardening', () => {
  it('rejects corrupt JSON, non-objects and another account’s blob', () => {
    const fallback = createFreshState('demo', null);
    expect(parseStoredState('{nope', 'demo', fallback)).toBeNull();
    expect(parseStoredState('"text"', 'demo', fallback)).toBeNull();
    expect(parseStoredState(JSON.stringify(createFreshState('local-x', null)), 'demo', fallback)).toBeNull();
    expect(parseStoredState(null, 'demo', fallback)).toBeNull();
  });

  it('never copies unknown or prototype-polluting keys', () => {
    const s = seedDemoState('demo') as unknown as Record<string, unknown>;
    const raw = JSON.stringify(s).replace(
      '{"accountId":"demo",',
      '{"accountId":"demo","__proto__":{"polluted":true},"password":"hunter2","isAdmin":true,',
    );
    const blob = JSON.parse(raw) as Record<string, unknown>;
    blob.mealPlan = { ...(blob.mealPlan as object), '__proto__': { polluted: true }, '2026-02-31': {} };
    blob.discomfortFlags = { '2026-12-15': { '__proto__': true, constructor: true, 'barbell-row': true } };
    (blob.profile as Record<string, unknown>).secret = 'nope';
    const clean = sanitizeAppState(blob, 'demo', createFreshState('demo', null))!;
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.keys(clean)).not.toContain('password');
    expect(Object.keys(clean)).not.toContain('isAdmin');
    expect(Object.keys(clean.profile)).not.toContain('secret');
    expect(Object.keys(clean.mealPlan)).not.toContain('__proto__');
    expect(Object.keys(clean.mealPlan)).not.toContain('2026-02-31');
    expect(clean.discomfortFlags['2026-12-15']).toEqual({ 'barbell-row': true });
    expect(clean.sessions.length).toBeGreaterThan(0);
  });

  it('drops corrupt entries and bounds values without wiping valid history', () => {
    const blob = JSON.parse(JSON.stringify(seedDemoState('demo'))) as Record<string, unknown>;
    const sessions = blob.sessions as unknown[];
    blob.sessions = [sessions[0], null, { id: 'x', localDate: '2026-02-31' }, sessions[0], ...sessions.slice(1)];
    (blob.profile as Record<string, unknown>).theme = 'evil';
    (blob.profile as Record<string, unknown>).timezone = 'Not/AZone';
    (blob.profile as Record<string, unknown>).reminderTime = '99:99';
    (blob.profile as Record<string, unknown>).displayName = 'x'.repeat(5000);
    (blob.onboarding as Record<string, unknown>).weightKg = Number.POSITIVE_INFINITY;
    (blob.onboarding as Record<string, unknown>).heightCm = 99999;
    blob.weightLog = [{ date: '2026-12-15', kg: 99999 }, { date: 'bad', kg: 70 }, { date: '2026-12-14', kg: '70' }];
    blob.activePlanId = 'no-such-plan';
    const clean = sanitizeAppState(blob, 'demo', createFreshState('demo', null))!;
    expect(clean.sessions).toHaveLength(sessions.length); // corrupt + duplicate gone, valid kept
    expect(clean.profile.theme).toBe('dark');
    expect(clean.profile.timezone).not.toBe('Not/AZone');
    expect(clean.profile.reminderTime).toBe('07:00');
    expect(clean.profile.displayName).toHaveLength(200);
    expect(clean.onboarding.weightKg).toBeNull();
    expect(clean.onboarding.heightCm).toBe(300);
    expect(clean.weightLog).toEqual([{ date: '2026-12-15', kg: 500 }]);
    expect(clean.activePlanId).toBeNull();
    expect(clean.plans).toHaveLength(1);
  });

  it('validates drafts and timers', () => {
    expect(parseStoredDraft('{bad')).toBeNull();
    expect(parseStoredDraft(JSON.stringify({ weekdayMap: {}, sessions: 'x', savedAt: '2026-12-15T08:00:00.000Z' }))).toBeNull();
    const draft = parseStoredDraft(JSON.stringify({
      weekdayMap: { 1: 'training', 2: 'evil' }, sessions: [], savedAt: '2026-12-15T08:00:00.000Z', extra: 1,
    }))!;
    expect(draft.weekdayMap[1]).toBe('training');
    expect(Object.keys(draft)).toEqual(['weekdayMap', 'sessions', 'savedAt']);
    expect(parseStoredTimer(JSON.stringify({ deadline: 'x', remainingMs: 1, paused: true }))).toBeNull();
    expect(parseStoredTimer(JSON.stringify({ deadline: 1000, remainingMs: 999_999_999, paused: true }), 1000)?.remainingMs).toBe(86_400_000);
  });
});

describe('local profiles', () => {
  it('gives colliding legacy emails distinct ids', () => {
    expect(legacyAccountIdForEmail('a+b@x.com')).toBe(legacyAccountIdForEmail('a-b@x.com'));
    expect(accountIdForEmail('a+b@x.com')).not.toBe(accountIdForEmail('a-b@x.com'));
    expect(accountIdForEmail('üser@x.com')).not.toBe(accountIdForEmail('user@x.com'));
    expect(isValidAccountId(accountIdForEmail('üser@x.com'))).toBe(true);
    expect(isValidAccountId('../../etc')).toBe(false);
    expect(isValidAccountId('wp:account')).toBe(false);
  });

  it('validates email length and shape', () => {
    expect(isValidEmail('a+b@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail(`${'a'.repeat(250)}@x.com`)).toBe(false);
    expect(isValidEmail('a b@x.com')).toBe(false);
  });

  it('deletes one profile completely and leaves others alone', () => {
    const map = new Map<string, string>([
      ['wp:v1:local-a', '{}'], ['wp:v1:local-b', '{}'], ['wp:account', 'local-a'],
      [draftStorageKey('local-a', 'plan-1'), '{}'], [draftStorageKey('local-b', 'plan-1'), '{}'],
      ['wp:draft:plan-1', '{}'], [timerStorageKey('local-a'), '{}'],
      [timerStorageKey('local-b'), '{}'], ['wp:rest-timer', '{}'], ['other-app', 'x'],
    ]);
    const storage: KeyValueStorage = {
      get length() { return map.size; },
      key: (i) => [...map.keys()][i] ?? null,
      getItem: (k) => map.get(k) ?? null,
      removeItem: (k) => { map.delete(k); },
    };
    deleteAccountStorage(storage, 'local-a', ['plan-1']);
    expect([...map.keys()].sort()).toEqual(
      ['other-app', draftStorageKey('local-b', 'plan-1'), timerStorageKey('local-b'), 'wp:v1:local-b'].sort(),
    );
  });
});

describe('dates, forms and exports', () => {
  it('only accepts real calendar dates', () => {
    expect(isValidISODate('2026-12-15')).toBe(true);
    expect(isValidISODate('2026-02-31')).toBe(false);
    expect(isValidISODate('__proto__')).toBe(false);
    expect(safeISODate('javascript:alert(1)', '2026-12-15')).toBe('2026-12-15');
  });

  it('bounds form numbers', () => {
    expect(boundedFormNumber('99999', 0, 2000)).toBe(2000);
    expect(boundedFormNumber('-5', 0, 2000)).toBe(0);
    expect(boundedFormNumber('abc', 0, 2000)).toBeNull();
    expect(boundedFormNumber('', 0, 2000)).toBeNull();
    expect(boundedFormNumber(Number.NaN, 0, 2000)).toBeNull();
  });

  it('neutralises CSV formula injection but keeps numbers numeric', () => {
    expect(csvCell('=HYPERLINK("https://evil.example","x")')).toBe(`"'=HYPERLINK(""https://evil.example"",""x"")"`);
    expect(csvCell('  +2+2')).toBe(`"'  +2+2"`);
    expect(csvCell('@SUM(1+1)')).toBe(`"'@SUM(1+1)"`);
    expect(csvCell('-2+2')).toBe(`"'-2+2"`);
    expect(csvCell(-2.5)).toBe('-2.5');
    expect(csvCell('Daal "special", rice')).toBe('"Daal ""special"", rice"');
    expect(toCSV([{ date: '2026-12-15', item: '=cmd', kcal: 500 }])).toContain(`"'=cmd"`);
  });

  it('uses a generic export filename with no identifier or path', () => {
    expect(safeExportFilename('json', '2026-12-15')).toBe('workout-planner-export-2026-12-15.json');
    expect(safeExportFilename('csv', '../../etc/passwd')).toMatch(/^workout-planner-export-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});

describe('security headers', () => {
  it('locks production to same-origin with no eval, framing or plugins', () => {
    const csp = contentSecurityPolicy(true);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toMatch(/https?:|\*/);
    const headers = Object.fromEntries(securityHeaders(true).map((h) => [h.key, h.value]));
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['Permissions-Policy']).toContain('camera=()');
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
    expect(headers['Strict-Transport-Security']).toBe('max-age=31536000');
  });

  it('allows HMR only in development and skips HSTS there', () => {
    expect(contentSecurityPolicy(false)).toContain("'unsafe-eval'");
    expect(contentSecurityPolicy(false)).toContain('ws:');
    expect(securityHeaders(false).some((h) => h.key === 'Strict-Transport-Security')).toBe(false);
  });
});
