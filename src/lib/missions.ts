/** Missions (tasks) and referrals — mirrors STONE's tasks.ts / referrals.ts. */

export interface Mission {
  id: string;
  title: string;
  detail: string;
  rewardNctr: number;
  /** How the client verifies it (server re-checks before paying). */
  kind: "join" | "follow" | "invite" | "daily";
}

export const MISSIONS: Mission[] = [
  { id: "join-channel", title: "Join the HIVE channel", detail: "Join @hive to get the latest drops.", rewardNctr: 2, kind: "join" },
  { id: "follow-x", title: "Follow HIVE on X", detail: "Follow the official HIVE account.", rewardNctr: 2, kind: "follow" },
  { id: "invite-1", title: "Invite 1 friend", detail: "Share your invite link — a friend joins the hive.", rewardNctr: 5, kind: "invite" },
  { id: "invite-3", title: "Invite 3 friends", detail: "Grow the colony to 3 verified friends.", rewardNctr: 15, kind: "invite" },
  { id: "daily-checkin", title: "Daily check-in", detail: "Open HIVE once a day.", rewardNctr: 1, kind: "daily" },
];

export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);

/**
 * Referral link for a Telegram user id — Mini App startapp deep link.
 * The start_param value (ref_<id>) is verified server-side on load.
 */
export const referralLink = (telegramId: number | null, botUsername = "hive_nectar_bot"): string =>
  telegramId ? `https://t.me/${botUsername}?startapp=ref_${telegramId}` : `https://t.me/${botUsername}?startapp`;

/** A referral counts once the invited friend's account is verified (server-side). */
export const REFERRAL_REWARD_NCTR = 7;
