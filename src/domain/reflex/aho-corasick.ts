/** One occurrence of a pattern. `end` is exclusive. */
export interface PatternMatch {
  pattern: string;
  start: number;
  end: number;
}

interface TrieNode {
  next: Map<string, TrieNode>;
  /** Longest proper suffix of this node's text that is also in the trie. */
  fail: TrieNode | null;
  /** Pattern ending exactly here. */
  pattern: string | null;
  /** Nearest node on the failure path that ends a pattern. */
  output: TrieNode | null;
}

const createNode = (): TrieNode => ({ next: new Map(), fail: null, pattern: null, output: null });

/**
 * Aho-Corasick matcher: finds every occurrence of many patterns in one pass over the text.
 * Building takes time linear in the total pattern length; searching is linear in the text length
 * plus the number of matches, however many patterns there are. That is why it can run on every
 * keystroke.
 */
export class AhoCorasick {
  private readonly root = createNode();

  /**
   * @param patterns - patterns to look for; empty and duplicate ones are ignored
   */
  constructor(patterns: Iterable<string>) {
    for (const pattern of patterns) this.insert(pattern);
    this.linkFailures();
  }

  private insert(pattern: string): void {
    if (pattern.length === 0) return;
    let node = this.root;
    for (const unit of pattern.split('')) {
      let child = node.next.get(unit);
      if (!child) {
        child = createNode();
        node.next.set(unit, child);
      }
      node = child;
    }
    node.pattern = pattern;
  }

  /** Breadth-first, so every shorter suffix is linked before a longer text needs it. */
  private linkFailures(): void {
    const queue: TrieNode[] = [];
    for (const child of this.root.next.values()) {
      child.fail = this.root;
      queue.push(child);
    }
    // The queue grows while it is being walked, which `for...of` over an array supports.
    for (const node of queue) {
      for (const [unit, child] of node.next) {
        const fail = this.step(node.fail ?? this.root, unit);
        child.fail = fail;
        child.output = fail.pattern === null ? fail.output : fail;
        queue.push(child);
      }
    }
  }

  /** Follows failure links until `unit` can be read, or returns the root. */
  private step(from: TrieNode, unit: string): TrieNode {
    let node: TrieNode | null = from;
    while (node) {
      const child = node.next.get(unit);
      if (child) return child;
      node = node.fail;
    }
    return this.root;
  }

  /**
   * Finds all matches, including overlapping and nested ones.
   * @param text - text to search
   * @returns matches ordered by end position, longest first at the same end
   */
  search(text: string): PatternMatch[] {
    const matches: PatternMatch[] = [];
    let node = this.root;
    for (let i = 0; i < text.length; i += 1) {
      node = this.step(node, text.charAt(i));
      for (let hit: TrieNode | null = node; hit; hit = hit.output) {
        if (hit.pattern === null) continue;
        matches.push({ pattern: hit.pattern, start: i + 1 - hit.pattern.length, end: i + 1 });
      }
    }
    return matches;
  }
}
