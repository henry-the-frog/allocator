// allocator.js — Memory allocator simulation

export class FirstFitAllocator {
  constructor(size) {
    this.size = size;
    this.blocks = [{ start: 0, size, free: true }];
    this._allocations = new Map(); // id → { start, size }
    this._nextId = 0;
  }

  alloc(requestSize) {
    for (let i = 0; i < this.blocks.length; i++) {
      const block = this.blocks[i];
      if (block.free && block.size >= requestSize) {
        const id = this._nextId++;
        this._allocations.set(id, { start: block.start, size: requestSize });

        if (block.size > requestSize) {
          this.blocks.splice(i, 1,
            { start: block.start, size: requestSize, free: false },
            { start: block.start + requestSize, size: block.size - requestSize, free: true }
          );
        } else {
          block.free = false;
        }
        return id;
      }
    }
    return null; // Out of memory
  }

  free(id) {
    const alloc = this._allocations.get(id);
    if (!alloc) return false;
    this._allocations.delete(id);

    // Find the block
    for (const block of this.blocks) {
      if (block.start === alloc.start) {
        block.free = true;
        break;
      }
    }

    this._coalesce();
    return true;
  }

  _coalesce() {
    for (let i = 0; i < this.blocks.length - 1; i++) {
      if (this.blocks[i].free && this.blocks[i + 1].free) {
        this.blocks[i].size += this.blocks[i + 1].size;
        this.blocks.splice(i + 1, 1);
        i--; // Re-check
      }
    }
  }

  get used() { return [...this._allocations.values()].reduce((s, a) => s + a.size, 0); }
  get available() { return this.blocks.filter(b => b.free).reduce((s, b) => s + b.size, 0); }
  get fragmentCount() { return this.blocks.filter(b => b.free).length; }
  get allocationCount() { return this._allocations.size; }

  get stats() {
    return {
      size: this.size,
      used: this.used,
      available: this.available,
      fragments: this.fragmentCount,
      allocations: this.allocationCount,
      utilization: this.used / this.size,
    };
  }
}

export class BestFitAllocator extends FirstFitAllocator {
  alloc(requestSize) {
    let bestIdx = -1;
    let bestSize = Infinity;

    for (let i = 0; i < this.blocks.length; i++) {
      const block = this.blocks[i];
      if (block.free && block.size >= requestSize && block.size < bestSize) {
        bestIdx = i;
        bestSize = block.size;
      }
    }

    if (bestIdx === -1) return null;

    const block = this.blocks[bestIdx];
    const id = this._nextId++;
    this._allocations.set(id, { start: block.start, size: requestSize });

    if (block.size > requestSize) {
      this.blocks.splice(bestIdx, 1,
        { start: block.start, size: requestSize, free: false },
        { start: block.start + requestSize, size: block.size - requestSize, free: true }
      );
    } else {
      block.free = false;
    }
    return id;
  }
}

export class PoolAllocator {
  constructor(blockSize, count) {
    this.blockSize = blockSize;
    this.count = count;
    this._free = Array.from({ length: count }, (_, i) => i);
    this._allocated = new Map();
    this._nextId = 0;
  }

  alloc() {
    if (this._free.length === 0) return null;
    const block = this._free.pop();
    const id = this._nextId++;
    this._allocated.set(id, block);
    return id;
  }

  free(id) {
    const block = this._allocated.get(id);
    if (block === undefined) return false;
    this._allocated.delete(id);
    this._free.push(block);
    return true;
  }

  get used() { return this._allocated.size; }
  get available() { return this._free.length; }
}
