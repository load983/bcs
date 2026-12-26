import assert from 'node:assert/strict';
import test from 'node:test';
import { getSafeTeacherReturnPath, getSessionExpiredRedirect } from './sessionExpiry.js';

test('expired teacher sessions return to the current page and preserve its query', () => {
  assert.equal(
    getSessionExpiredRedirect('/teacher/create', '?pending=exam-1'),
    '/teacher/login?sessionExpired=1&next=%2Fteacher%2Fcreate%3Fpending%3Dexam-1'
  );
});

test('expired sessions use the correct login route for each role', () => {
  assert.equal(getSessionExpiredRedirect('/admin/dashboard'), '/admin/login?sessionExpired=1&next=%2Fadmin%2Fdashboard');
  assert.equal(getSessionExpiredRedirect('/exam/live'), '/student/auth?sessionExpired=1&next=%2Fexam%2Flive');
  assert.equal(getSessionExpiredRedirect('/public/page'), null);
});

test('teacher return paths cannot redirect to login/register or an external URL', () => {
  assert.equal(getSafeTeacherReturnPath('/teacher/create?pending=exam-1'), '/teacher/create?pending=exam-1');
  assert.equal(getSafeTeacherReturnPath('https://attacker.example'), '/teacher/dashboard');
  assert.equal(getSafeTeacherReturnPath('/teacher/login?next=//attacker.example'), '/teacher/dashboard');
  assert.equal(getSafeTeacherReturnPath(null), '/teacher/dashboard');
});
