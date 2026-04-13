import fs from "fs";
import path from "path";
import type {
  RawComment,
  Participant,
  Version,
  RawDerivedObject,
  DocumentSection,
  SectionDiff,
  Thread,
  SectionMeta,
  VersionPair,
} from "./types";
import { parseDocument } from "./parse-document";
import { diffSections } from "./compute-diff";
import { buildThreads, buildSectionMeta } from "./threads";

const SEED_DIR = path.join(process.cwd(), "seed-data");

function readJSON<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(SEED_DIR, filename), "utf-8"));
}

function readMarkdown(filename: string): string {
  return fs.readFileSync(path.join(SEED_DIR, filename), "utf-8");
}

export interface ReviewData {
  comments: RawComment[];
  participants: Participant[];
  versions: Version[];
  derivedObjects: RawDerivedObject[];
  documents: Record<string, string>; // v1/v2/v3 -> markdown content
  parsedDocs: Record<string, DocumentSection[]>;
  diff: SectionDiff[];
  threads: Thread[];
  sectionMeta: SectionMeta[];
  versionPair: VersionPair;
  fromVersion: Version;
  toVersion: Version;
}

export function loadReviewData(versionPair: VersionPair = "v1-v2"): ReviewData {
  const comments = readJSON<RawComment[]>("comments.json");
  const participants = readJSON<Participant[]>("participants.json");
  const versions = readJSON<Version[]>("versions.json");
  const derivedObjects = readJSON<RawDerivedObject[]>("derived-objects.json");

  const documents: Record<string, string> = {};
  const parsedDocs: Record<string, DocumentSection[]> = {};

  for (const v of versions) {
    documents[v.id] = readMarkdown(v.file);
    parsedDocs[v.id] = parseDocument(documents[v.id]);
  }

  const [fromId, toId] = versionPair.split("-") as ["v1" | "v2" | "v3", "v1" | "v2" | "v3"];
  const fromVersion = versions.find((v) => v.id === fromId)!;
  const toVersion = versions.find((v) => v.id === toId)!;

  const diff = diffSections(parsedDocs[fromId], parsedDocs[toId]);

  // Build threads mapped to the "to" version's sections
  const threads = buildThreads(comments, participants, parsedDocs[toId], toId as "v2" | "v3");
  const sectionMeta = buildSectionMeta(parsedDocs[toId], threads);

  return {
    comments,
    participants,
    versions,
    derivedObjects,
    documents,
    parsedDocs,
    diff,
    threads,
    sectionMeta,
    versionPair,
    fromVersion,
    toVersion,
  };
}
