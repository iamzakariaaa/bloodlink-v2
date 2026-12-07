import {
  BinaryHeap,
  type Comparator,
} from "./binary-heap.js";

export class TopK<T> {
  private readonly heap: BinaryHeap<T>;

  constructor(
    private readonly limit: number,
    private readonly compare: Comparator<T>
  ) {
    if (
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new RangeError(
        "Top-K limit must be a positive integer"
      );
    }

    // Reverse the ranking comparator so that
    // the worst retained candidate is the root.
    this.heap = new BinaryHeap<T>(
      (a, b) => compare(b, a)
    );
  }

  add(candidate: T): void {
    if (this.heap.size < this.limit) {
      this.heap.push(candidate);
      return;
    }

    const worst = this.heap.peek()!;

    if (this.compare(candidate, worst) < 0) {
      this.heap.replaceRoot(candidate);
    }
  }

  addMany(candidates: Iterable<T>): void {
    for (const candidate of candidates) {
      this.add(candidate);
    }
  }

  results(): T[] {
    return this.heap
      .toArray()
      .sort(this.compare);
  }

  get size(): number {
    return this.heap.size;
  }
}
