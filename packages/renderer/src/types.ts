// packages/renderer/src/types.ts

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type NodeAttrs = Record<string, any>;

export interface TipTapMark {
  type: string;
  attrs?: NodeAttrs;
}

export interface TipTapNode {
  type: string;
  attrs?: NodeAttrs;
  content?: TipTapNode[];
  marks?: TipTapMark[];
  text?: string;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

