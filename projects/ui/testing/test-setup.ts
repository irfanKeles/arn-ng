import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { parkPointer } from './pointer';

// The unit-test builder initializes the TestBed environment (errorOnUnknownElements and
// errorOnUnknownProperties on) before this file runs, so it only adds the per-test providers.

// Vitest's tester page ships `<html lang="en">`; Karma's had no lang. The specs own the document's
// attributes, so they start from a bare `<html>` as before.
// eslint-disable-next-line no-restricted-globals -- test environment, not library code
document.documentElement.removeAttribute('lang');

// All tests run zoneless: zone.js is not loaded into the test environment (SKILL §4).
//
// The real mouse is parked before every test, not after: the test files share a page and its
// mouse (`isolate: false`), and a before-hook also covers what a file's beforeAll / afterAll, a
// failed test or the file before left behind (testing/pointer.ts, rules/quality.md).
beforeEach(async () => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()],
  });
  // eslint-disable-next-line no-restricted-globals -- test environment, not library code
  await parkPointer(document);
});
