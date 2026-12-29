export type Team = "blue" | "red";
export type DraftAction = "ban" | "pick";

export const FORCED_BANS = [303, 304] as const;
export const AVAILABLE_MAP_IDS = ["0", "1", "2", "3", "4"] as const;

export interface DraftStep {
  step: number;
  phase: "Ban Phase 1" | "Pick Phase 1" | "Ban Phase 2" | "Pick Phase 2";
  team: Team;
  action: DraftAction;
  label: string;
}

export const DRAFT_SEQUENCE: DraftStep[] = [
  // Ban Phase 1
  { step: 1,  phase: "Ban Phase 1",  team: "blue", action: "ban",  label: "Blue Ban 1" },
  { step: 2,  phase: "Ban Phase 1",  team: "red",  action: "ban",  label: "Red Ban 1" },
  { step: 3,  phase: "Ban Phase 1",  team: "blue", action: "ban",  label: "Blue Ban 2" },
  { step: 4,  phase: "Ban Phase 1",  team: "red",  action: "ban",  label: "Red Ban 2" },

  // Pick Phase 1
  { step: 5,  phase: "Pick Phase 1", team: "blue", action: "pick", label: "Blue Pick 1" },
  { step: 6,  phase: "Pick Phase 1", team: "red",  action: "pick", label: "Red Pick 1" },
  { step: 7,  phase: "Pick Phase 1", team: "red",  action: "pick", label: "Red Pick 2" },
  { step: 8,  phase: "Pick Phase 1", team: "blue", action: "pick", label: "Blue Pick 2" },

  // Ban Phase 2
  { step: 9,  phase: "Ban Phase 2",  team: "red",  action: "ban",  label: "Red Ban 3" },
  { step: 10, phase: "Ban Phase 2",  team: "blue", action: "ban",  label: "Blue Ban 3" },

  // Pick Phase 2
  { step: 11, phase: "Pick Phase 2", team: "red",  action: "pick", label: "Red Pick 3" },
  { step: 12, phase: "Pick Phase 2", team: "blue", action: "pick", label: "Blue Pick 3" },
  { step: 13, phase: "Pick Phase 2", team: "blue", action: "pick", label: "Blue Pick 4" },
  { step: 14, phase: "Pick Phase 2", team: "red",  action: "pick", label: "Red Pick 4" },
];