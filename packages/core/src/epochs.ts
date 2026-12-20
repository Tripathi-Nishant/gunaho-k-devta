export type WorkshopStatus =
  | "LOBBY"
  | "DOORS_LOCKED"
  | "SEEDING"
  | "SHUFFLED"
  | "CONFIRMING"
  | "SEALED"
  | "DROPOUT_PENDING"
  | "FRESH_SEASON"
  | "AUCTION_OPEN"
  | "AUCTION_CLOSED"
  | "REASSIGNED"
  | "REVEAL_DAY"
  | "ARCHIVED";

export type SeasonStatus = "LIVE" | "DEAD" | "SEALED" | "REVEALED";

const ALLOWED_TRANSITIONS: Record<WorkshopStatus, WorkshopStatus[]> = {
  LOBBY: ["DOORS_LOCKED"],
  DOORS_LOCKED: ["SEEDING"],
  SEEDING: ["SHUFFLED"],
  SHUFFLED: ["CONFIRMING"],
  CONFIRMING: ["SEALED", "DROPOUT_PENDING"],
  SEALED: ["DROPOUT_PENDING", "REVEAL_DAY"],
  DROPOUT_PENDING: ["SEALED", "FRESH_SEASON", "AUCTION_OPEN"],
  FRESH_SEASON: ["SEEDING"],
  AUCTION_OPEN: ["AUCTION_CLOSED"],
  AUCTION_CLOSED: ["REASSIGNED"],
  REASSIGNED: ["SEALED", "CONFIRMING"],
  REVEAL_DAY: ["ARCHIVED"],
  ARCHIVED: [],
};

export class IllegalTransitionError extends Error {
  readonly from: WorkshopStatus;
  readonly to: WorkshopStatus;

  constructor(from: WorkshopStatus, to: WorkshopStatus) {
    super(`ILLEGAL_TRANSITION: Cannot transition workshop from ${from} to ${to}`);
    this.name = "IllegalTransitionError";
    this.from = from;
    this.to = to;
  }
}

export function canTransition(
  from: WorkshopStatus,
  to: WorkshopStatus
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionWorkshop(
  from: WorkshopStatus,
  to: WorkshopStatus
): WorkshopStatus {
  if (!canTransition(from, to)) {
    throw new IllegalTransitionError(from, to);
  }
  return to;
}

export interface EpochState {
  epoch: number;
  status: SeasonStatus;
  revealUnlockAt: string | null;
}

export const SIMULATED_TIMELOCK_MS = 30_000;
export const CANCEL_WINDOW_MS = 30_000;

export function startFreshSeason(
  currentEpoch: number,
  nowMs = Date.now(),
  timelockMs = SIMULATED_TIMELOCK_MS
): { deadEpoch: number; next: EpochState } {
  return {
    deadEpoch: currentEpoch,
    next: {
      epoch: currentEpoch + 1,
      status: "LIVE",
      revealUnlockAt: new Date(nowMs + timelockMs).toISOString(),
    },
  };
}
