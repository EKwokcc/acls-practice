import Dexie, { type Table } from "dexie";
import type { Question, SrsState, StatsRecord, Settings } from "../types";

interface OverrideRecord {
  id: string;
  question: Question;
}
interface DeletedRecord {
  id: string;
}

class AclsDB extends Dexie {
  userQuestions!: Table<Question, string>;
  overrides!: Table<OverrideRecord, string>;
  deletedIds!: Table<DeletedRecord, string>;
  srs!: Table<SrsState, string>;
  stats!: Table<StatsRecord, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super("acls-practice");
    this.version(1).stores({
      userQuestions: "id, category",
      overrides: "id",
      deletedIds: "id",
      srs: "questionId, dueAt, box",
      stats: "id",
      settings: "id",
    });
  }
}

export const db = new AclsDB();
