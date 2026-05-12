import { createRequire } from "module";
import * as path from "path";

const _require = createRequire(__filename);

interface NativeIndex {
  addItem(index: number, vector: number[]): void;
  build(numTrees: number, numThreads?: number): void;
  unbuild(): void;
  save(filename: string, prefault?: boolean): void;
  load(filename: string, prefault?: boolean): void;
  unload(): void;
  getDistance(i: number, j: number): number;
  getNnsByItem(
    item: number,
    n: number,
    searchK?: number,
    includeDistances?: boolean
  ): number[] | { neighbors: number[]; distances: number[] };
  getNnsByVector(
    vector: number[],
    n: number,
    searchK?: number,
    includeDistances?: boolean
  ): number[] | { neighbors: number[]; distances: number[] };
  getNItems(): number;
  getNTrees(): number;
  getItem(item: number): number[];
  setSeed(seed: number): void;
  onDiskBuild(filename: string): void;
  verbose(v: boolean): void;
  getF(): number;
}

interface NativeAddon {
  AnnoyIndexAngular: new (f: number) => NativeIndex;
  AnnoyIndexEuclidean: new (f: number) => NativeIndex;
  AnnoyIndexManhattan: new (f: number) => NativeIndex;
  AnnoyIndexDotProduct: new (f: number) => NativeIndex;
}

const addon: NativeAddon = _require(
  path.join(__dirname, "..", "build", "Release", "annoy.node")
);

export type Metric =
  | "angular"
  | "euclidean"
  | "manhattan"
  | "dot";

export interface NearestNeighborsResult {
  neighbors: number[];
  distances: number[];
}

export class AnnoyIndex {
  private index: NativeIndex;

  constructor(f: number, metric: Metric = "angular") {
    const constructors: Record<Metric, new (f: number) => NativeIndex> = {
      angular: addon.AnnoyIndexAngular,
      euclidean: addon.AnnoyIndexEuclidean,
      manhattan: addon.AnnoyIndexManhattan,
      dot: addon.AnnoyIndexDotProduct,
    };

    const Ctor = constructors[metric];
    if (!Ctor) {
      throw new Error(
        `Unknown metric "${metric}". Use: angular, euclidean, manhattan, dot`
      );
    }
    this.index = new Ctor(f);
  }

  addItem(index: number, vector: number[]): void {
    this.index.addItem(index, vector);
  }

  build(numTrees: number, numThreads: number = -1): void {
    this.index.build(numTrees, numThreads);
  }

  unbuild(): void {
    this.index.unbuild();
  }

  save(filename: string, prefault: boolean = false): void {
    this.index.save(filename, prefault);
  }

  load(filename: string, prefault: boolean = false): void {
    this.index.load(filename, prefault);
  }

  unload(): void {
    this.index.unload();
  }

  getDistance(i: number, j: number): number {
    return this.index.getDistance(i, j);
  }

  getNnsByItem(
    item: number,
    n: number,
    searchK: number,
    includeDistances: true
  ): NearestNeighborsResult;
  getNnsByItem(
    item: number,
    n: number,
    searchK?: number,
    includeDistances?: false
  ): number[];
  getNnsByItem(
    item: number,
    n: number,
    searchK: number = -1,
    includeDistances: boolean = false
  ): number[] | NearestNeighborsResult {
    return this.index.getNnsByItem(
      item,
      n,
      searchK,
      includeDistances
    ) as number[] | NearestNeighborsResult;
  }

  getNnsByVector(
    vector: number[],
    n: number,
    searchK: number,
    includeDistances: true
  ): NearestNeighborsResult;
  getNnsByVector(
    vector: number[],
    n: number,
    searchK?: number,
    includeDistances?: false
  ): number[];
  getNnsByVector(
    vector: number[],
    n: number,
    searchK: number = -1,
    includeDistances: boolean = false
  ): number[] | NearestNeighborsResult {
    return this.index.getNnsByVector(
      vector,
      n,
      searchK,
      includeDistances
    ) as number[] | NearestNeighborsResult;
  }

  getNItems(): number {
    return this.index.getNItems();
  }

  getNTrees(): number {
    return this.index.getNTrees();
  }

  getItem(item: number): number[] {
    return this.index.getItem(item);
  }

  setSeed(seed: number): void {
    this.index.setSeed(seed);
  }

  onDiskBuild(filename: string): void {
    this.index.onDiskBuild(filename);
  }

  verbose(v: boolean): void {
    this.index.verbose(v);
  }

  getF(): number {
    return this.index.getF();
  }
}

export default AnnoyIndex;
