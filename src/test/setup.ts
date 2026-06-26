import * as matchers from '@testing-library/jest-dom/matchers';
import { expect, beforeEach, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

expect.extend(matchers);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});
