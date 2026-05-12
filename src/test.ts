import { AnnoyIndex, Metric } from "./index";
import * as fs from "fs";
import * as path from "path";

const DIMS = 40;
const NUM_ITEMS = 1000;
const NUM_TREES = 10;
const tmpFile = path.join(__dirname, "..", "test_index.ann");

let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${msg}`);
  } else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function randomVector(dims: number): number[] {
  return Array.from({ length: dims }, () => Math.random() * 2 - 1);
}

function cleanup() {
  try {
    fs.unlinkSync(tmpFile);
  } catch {}
}

console.log("=== annoy-node test suite ===\n");

// Test 1: Basic build and query (Angular)
console.log("Test 1: Build and query (Angular)");
{
  const index = new AnnoyIndex(DIMS, "angular");
  for (let i = 0; i < NUM_ITEMS; i++) {
    index.addItem(i, randomVector(DIMS));
  }
  index.build(NUM_TREES);

  assert(index.getNItems() === NUM_ITEMS, `getNItems() === ${NUM_ITEMS}`);
  assert(index.getNTrees() === NUM_TREES, `getNTrees() === ${NUM_TREES}`);
  assert(index.getF() === DIMS, `getF() === ${DIMS}`);

  const neighbors = index.getNnsByItem(0, 10);
  assert(Array.isArray(neighbors), "getNnsByItem returns array");
  assert(neighbors.length === 10, "returns 10 neighbors");
  assert(neighbors[0] === 0, "nearest neighbor of item 0 is itself");
}

// Test 2: Include distances
console.log("\nTest 2: Include distances");
{
  const index = new AnnoyIndex(DIMS, "angular");
  for (let i = 0; i < 100; i++) {
    index.addItem(i, randomVector(DIMS));
  }
  index.build(NUM_TREES);

  const result = index.getNnsByItem(0, 5, -1, true);
  assert(
    "neighbors" in result && "distances" in result,
    "result has neighbors and distances"
  );
  assert(result.neighbors.length === 5, "5 neighbors returned");
  assert(result.distances.length === 5, "5 distances returned");
  assert(result.distances[0] === 0, "distance to self is 0");
}

// Test 3: getNnsByVector
console.log("\nTest 3: getNnsByVector");
{
  const index = new AnnoyIndex(DIMS, "euclidean");
  const vectors: number[][] = [];
  for (let i = 0; i < 100; i++) {
    const v = randomVector(DIMS);
    vectors.push(v);
    index.addItem(i, v);
  }
  index.build(NUM_TREES);

  const result = index.getNnsByVector(vectors[0], 5);
  assert(Array.isArray(result), "getNnsByVector returns array");
  assert(result[0] === 0, "closest to vector[0] is item 0");
}

// Test 4: Save and load
console.log("\nTest 4: Save and load");
{
  cleanup();
  const index = new AnnoyIndex(DIMS, "angular");
  for (let i = 0; i < 100; i++) {
    index.addItem(i, randomVector(DIMS));
  }
  index.build(NUM_TREES);
  index.save(tmpFile);

  const loaded = new AnnoyIndex(DIMS, "angular");
  loaded.load(tmpFile);
  assert(loaded.getNItems() === 100, "loaded index has 100 items");
  assert(loaded.getNTrees() === NUM_TREES, `loaded index has ${NUM_TREES} trees`);

  const item = loaded.getItem(0);
  assert(item.length === DIMS, `getItem returns vector of length ${DIMS}`);
  cleanup();
}

// Test 5: getDistance
console.log("\nTest 5: getDistance");
{
  const index = new AnnoyIndex(DIMS, "euclidean");
  const v = randomVector(DIMS);
  index.addItem(0, v);
  index.addItem(1, v);
  index.build(1);
  const dist = index.getDistance(0, 1);
  assert(Math.abs(dist) < 1e-6, `distance between identical vectors is ~0 (got ${dist})`);
}

// Test 6: All metrics
console.log("\nTest 6: All metrics");
{
  const metrics: Metric[] = ["angular", "euclidean", "manhattan", "dot"];
  for (const metric of metrics) {
    const index = new AnnoyIndex(DIMS, metric);
    for (let i = 0; i < 50; i++) {
      index.addItem(i, randomVector(DIMS));
    }
    index.build(5);
    const nn = index.getNnsByItem(0, 5);
    assert(nn.length === 5, `${metric}: returns 5 neighbors`);
  }
}

// Test 7: setSeed reproducibility
console.log("\nTest 7: setSeed reproducibility");
{
  const vectors = Array.from({ length: 100 }, () => randomVector(DIMS));
  function buildWithSeed(seed: number): number[] {
    const idx = new AnnoyIndex(DIMS, "angular");
    idx.setSeed(seed);
    for (let i = 0; i < 100; i++) {
      idx.addItem(i, vectors[i]);
    }
    idx.build(5);
    return idx.getNnsByItem(0, 10);
  }
  const r1 = buildWithSeed(42);
  const r2 = buildWithSeed(42);
  assert(
    JSON.stringify(r1) === JSON.stringify(r2),
    "same seed produces same results"
  );
}

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
