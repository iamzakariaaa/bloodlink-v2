import test from "node:test";
import assert from "node:assert/strict";

import { BinaryHeap } from "./binary-heap.js";
import { TopK } from "./top-k.js";

const ascending = (
  a: number,
  b: number
) => a - b;

test("heap maintains ascending priority", () => {
  const heap = new BinaryHeap<number>(
    ascending
  );

  [8, 3, 12, 1, 7].forEach(
    (value) => heap.push(value)
  );

  assert.equal(heap.peek(), 1);

  assert.deepEqual(
    [
      heap.pop(),
      heap.pop(),
      heap.pop(),
      heap.pop(),
      heap.pop(),
    ],
    [1, 3, 7, 8, 12]
  );

  assert.equal(heap.size, 0);
  assert.equal(heap.pop(), undefined);
});

test("heap replaces root correctly", () => {
  const heap = new BinaryHeap<number>(
    ascending
  );

  [1, 3, 5].forEach(
    (value) => heap.push(value)
  );

  assert.equal(heap.replaceRoot(8), 1);

  assert.equal(heap.peek(), 3);
});

test("TopK returns the best three values", () => {
  const top = new TopK<number>(
    3,
    ascending
  );

  top.addMany([9, 2, 7, 1, 8, 3]);

  assert.deepEqual(
    top.results(),
    [1, 2, 3]
  );
});

test("TopK supports descending rankings", () => {
  const top = new TopK<number>(
    3,
    (a, b) => b - a
  );

  top.addMany([9, 2, 7, 1, 8, 3]);

  assert.deepEqual(
    top.results(),
    [9, 8, 7]
  );
});

test("TopK handles fewer candidates than K", () => {
  const top = new TopK<number>(
    10,
    ascending
  );

  top.addMany([3, 1]);

  assert.deepEqual(
    top.results(),
    [1, 3]
  );
});

test("TopK handles empty input", () => {
  const top = new TopK<number>(
    5,
    ascending
  );

  assert.deepEqual(top.results(), []);
});

test("TopK handles duplicate values", () => {
  const top = new TopK<number>(
    3,
    ascending
  );

  top.addMany([5, 1, 1, 2, 3]);

  assert.deepEqual(
    top.results(),
    [1, 1, 2]
  );
});

test("TopK rejects invalid limits", () => {
  assert.throws(
    () => new TopK<number>(0, ascending),
    RangeError
  );
});

test("TopK agrees with full sorting", () => {
  const values = Array.from(
    { length: 10000 },
    (_, index) => (index * 7919) % 100003
  );

  const top = new TopK<number>(
    20,
    ascending
  );

  top.addMany(values);

  const expected = [...values]
    .sort(ascending)
    .slice(0, 20);

  assert.deepEqual(
    top.results(),
    expected
  );
});
