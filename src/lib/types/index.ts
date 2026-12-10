export type HeirRelation = "wife" | "husband" | "son" | "daughter" | "brother" | "sister";

export type Heir = {
  id: string;
  name: string;
  relation: HeirRelation;
  /** true হলে ওয়ারিশ নামজারিকৃত — তার অংশ বাদ দিতে হবে */
  mutated?: boolean;
};

export type Owner = {
  name: string;
  ana: number;
  gonda: number;
  kora: number;
  kranti: number;
  til: number;
  /** true হলে মালিকের দখল নেই; হিস্যা অপরিবর্তিত থাকবে, তবে ফলাফলে জমি শূন্য হবে */
  noPossession?: boolean;
  /** true হলে মালিক নামজারিকৃত (খারিজ) — মূল খতিয়ানের হিসাবে গণ্য হবে না */
  mutated?: boolean;
  totalLand?: number;
  shareRatio?: number;
  /** কার্যকর (নরমালাইজড) হিস্যা: activeShare / totalActiveShare */
  effectiveShare?: number;
  /** মূল হিস্যা (mutation বাদ দেওয়ার আগের অংশ) */
  originalShare?: number;
  /** true হলে মালিক মৃত — তার অংশ ওয়ারিশদের মধ্যে ভাগ হবে */
  deceased?: boolean;
  /** মৃত মালিকের ওয়ারিশরা */
  heirs?: Heir[];
};

export type Dag = {
  name: string;
  land: number;
  landType?: string;
  remarks?: string;
  gongEntries?: DagGongAllocation[];
  /** @deprecated Use gongAllocations for new data */
  gongAllocation?: DagGongAllocation;
  /** @deprecated Use gongEntries for new data */
  gongAllocations?: DagGongAllocation[];
};

export type DagGongAllocation = {
  ownerNames: string[];
  ana?: number;
  gonda?: number;
  kora?: number;
  kranti?: number;
  til?: number;
};

export type KhatiyanHeader = {
  surveyType: string;
  district: string;
  khatiyanNo: string;
  thana: string;
  mouja: string;
  jlNo: string;
  reSaNo?: string;
  correspondingKhatiyanNo?: string;
  remarks?: string;
};

export type ValidationError = {
  type: string;
  message: string;
};

export type DeleteModalType = {
  show: boolean;
  type: "owner" | "dag" | null;
  index: number;
  name: string;
};

export type ResetModalType = {
  show: boolean;
};

export type ResultRow = {
  dagName: string;
  landType?: string;
  ownerName: string;
  land: number;
  /** মৃত মালিকের মূল রো (muted/strikethrough দেখাতে) */
  isDeceased?: boolean;
  /** ওয়ারিশের রো */
  isHeir?: boolean;
  /** ওয়ারিশ নামজারিকৃত */
  isHeirMutated?: boolean;
  /** ওয়ারিশের পিতৃ/মাতা/স্বামী (মালিক) — চার্ট রঙের জন্য */
  parentOwner?: string;
  relation?: HeirRelation;
};
