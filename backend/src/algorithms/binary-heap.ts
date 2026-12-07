export type Comparator<T> = (
  a: T,
  b: T
) => number;

export class BinaryHeap<T> {
  private readonly items: T[] = [];

  constructor(
    private readonly compare: Comparator<T>
  ) {}

  get size(): number {
    return this.items.length;
  }

  peek(): T | undefined {
    return this.items[0];
  }

  push(item: T): void {
    this.items.push(item);
    this.siftUp(this.items.length - 1);
  }

  pop(): T | undefined {
    if (this.items.length === 0) {
      return undefined;
    }

    const root = this.items[0];
    const last = this.items.pop()!;

    if (this.items.length > 0) {
      this.items[0] = last;
      this.siftDown(0);
    }

    return root;
  }

  replaceRoot(item: T): T | undefined {
    if (this.items.length === 0) {
      this.push(item);
      return undefined;
    }

    const previous = this.items[0];

    this.items[0] = item;
    this.siftDown(0);

    return previous;
  }

  toArray(): T[] {
    return [...this.items];
  }

  private siftUp(index: number): void {
    while (index > 0) {
      const parent = Math.floor(
        (index - 1) / 2
      );

      if (
        this.compare(
          this.items[index],
          this.items[parent]
        ) >= 0
      ) {
        break;
      }

      this.swap(index, parent);
      index = parent;
    }
  }

  private siftDown(index: number): void {
    const length = this.items.length;

    while (true) {
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      let smallest = index;

      if (
        left < length &&
        this.compare(
          this.items[left],
          this.items[smallest]
        ) < 0
      ) {
        smallest = left;
      }

      if (
        right < length &&
        this.compare(
          this.items[right],
          this.items[smallest]
        ) < 0
      ) {
        smallest = right;
      }

      if (smallest === index) {
        break;
      }

      this.swap(index, smallest);
      index = smallest;
    }
  }

  private swap(a: number, b: number): void {
    [
      this.items[a],
      this.items[b],
    ] = [
      this.items[b],
      this.items[a],
    ];
  }
}
