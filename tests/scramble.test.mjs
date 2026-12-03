import test from 'node:test';
import assert from 'node:assert/strict';
import { renderScrambleFrame } from '../src/components/ui/scramble.ts';

test('returns the starting text at elapsed zero', () => {
  const result = renderScrambleFrame({
    from: '91.79',
    to: '229.45',
    elapsed: 0,
    random: () => 0.999,
  });

  assert.equal(result, '91.79');
});

test('keeps target formatting fixed and settles digits left to right', () => {
  const options = {
    from: '0000',
    to: '1234',
    random: () => 0.999,
  };

  assert.equal(renderScrambleFrame({ ...options, elapsed: 180 }), '9999');
  assert.equal(renderScrambleFrame({ ...options, elapsed: 440 }), '1299');
  assert.equal(renderScrambleFrame({ ...options, elapsed: 699 }), '1239');
  assert.equal(renderScrambleFrame({ ...options, elapsed: 700 }), '1234');
});

test('preserves decimal and grouping punctuation throughout interpolation', () => {
  const options = {
    from: '0.00',
    to: '1,234.50',
    random: () => 0,
  };

  assert.equal(renderScrambleFrame({ ...options, elapsed: 90 }), '0,000.00');
  for (const elapsed of [1, 90, 180, 400, 699]) {
    const result = renderScrambleFrame({ ...options, elapsed });
    assert.equal(result[1], ',');
    assert.equal(result[5], '.');
    assert.equal(result.length, 8);
  }
  assert.equal(renderScrambleFrame({ ...options, elapsed: 700 }), '1,234.50');
});

test('handles empty and shorter targets without trailing characters', () => {
  assert.equal(
    renderScrambleFrame({ from: '', to: '42.10', elapsed: 500, duration: 500 }),
    '42.10'
  );
  assert.equal(
    renderScrambleFrame({ from: '1,234.50', to: '', elapsed: 500, duration: 500 }),
    ''
  );
  assert.equal(
    renderScrambleFrame({ from: '1,234.50', to: '8', elapsed: 500, duration: 500 }),
    '8'
  );
});

test('uses wall-clock completion even after a single very long frame', () => {
  assert.equal(
    renderScrambleFrame({
      from: '1.00',
      to: '250.25',
      elapsed: 60_000,
      duration: 700,
      random: () => 0.999,
    }),
    '250.25'
  );
});
