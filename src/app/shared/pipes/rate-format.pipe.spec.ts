/// <reference types="jasmine" />
import { RateFormatPipe } from './rate-format.pipe';

describe('RateFormatPipe', () => {
  const pipe = new RateFormatPipe();

  it('formats to 1 decimal by default', () => {
    expect(pipe.transform(75.8)).toBe('75.8%');
  });

  it('formats integers with a trailing .0', () => {
    expect(pipe.transform(100)).toBe('100.0%');
  });

  it('respects custom decimal count', () => {
    expect(pipe.transform(12.3456, 2)).toBe('12.35%');
    expect(pipe.transform(12.3456, 0)).toBe('12%');
  });

  it('handles zero', () => {
    expect(pipe.transform(0)).toBe('0.0%');
  });
});
