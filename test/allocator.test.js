import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FirstFitAllocator, BestFitAllocator, PoolAllocator } from '../src/index.js';

describe('FirstFitAllocator', () => {
  it('should allocate memory', () => {
    const a = new FirstFitAllocator(1024);
    const id = a.alloc(256);
    assert.ok(id !== null);
    assert.equal(a.used, 256);
    assert.equal(a.available, 768);
  });
  it('should free memory', () => {
    const a = new FirstFitAllocator(1024);
    const id = a.alloc(256);
    a.free(id);
    assert.equal(a.available, 1024);
  });
  it('should return null when full', () => {
    const a = new FirstFitAllocator(100);
    a.alloc(100);
    assert.equal(a.alloc(1), null);
  });
  it('should coalesce free blocks', () => {
    const a = new FirstFitAllocator(100);
    const a1 = a.alloc(30);
    const a2 = a.alloc(30);
    const a3 = a.alloc(30);
    a.free(a1); a.free(a3); // Fragment
    a.free(a2); // Should coalesce all
    assert.equal(a.fragmentCount, 1);
    assert.equal(a.available, 100);
  });
  it('should track stats', () => {
    const a = new FirstFitAllocator(1000);
    a.alloc(200); a.alloc(300);
    assert.equal(a.stats.used, 500);
    assert.ok(a.stats.utilization > 0.4);
  });
});

describe('BestFitAllocator', () => {
  it('should choose smallest fitting block', () => {
    const a = new BestFitAllocator(100);
    const a1 = a.alloc(30); // [0-30]
    a.alloc(20); // [30-50]
    a.free(a1); // Free [0-30]
    // Now free: [0-30] (30 bytes), [50-100] (50 bytes)
    // Best fit for 25 should choose [0-30]
    a.alloc(25);
    assert.equal(a.blocks[0].free, false); // [0-25] allocated
    assert.equal(a.blocks[1].size, 5); // [25-30] free fragment
  });
});

describe('PoolAllocator', () => {
  it('should allocate from pool', () => {
    const p = new PoolAllocator(64, 10);
    assert.ok(p.alloc() !== null);
    assert.equal(p.used, 1);
    assert.equal(p.available, 9);
  });
  it('should return to pool on free', () => {
    const p = new PoolAllocator(64, 5);
    const ids = [];
    for (let i = 0; i < 5; i++) ids.push(p.alloc());
    assert.equal(p.available, 0);
    p.free(ids[0]);
    assert.equal(p.available, 1);
  });
  it('should return null when exhausted', () => {
    const p = new PoolAllocator(64, 2);
    p.alloc(); p.alloc();
    assert.equal(p.alloc(), null);
  });
});
