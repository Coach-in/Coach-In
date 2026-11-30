// Calls used by the athlete and coach profile pages to edit their own data
import { request } from "@/app/programation/lib/api";

export interface TagCategory {
  id: string;
  name: string;
}

export interface ProfileTag {
  id: string;
  name: string;
  category?: TagCategory | null;
}

export interface AccountChanges {
  username?: string;
  email?: string;
  // Left out when the user doesn't want to change it
  password?: string;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const profileApi = {
  updateAccount: (token: string, userId: string, changes: AccountChanges) =>
    request<{ message: string }>(token, `/users/${userId}`, json("PATCH", changes)),

  updateAthlete: (token: string, athleteId: string, changes: { age?: number; goals?: string; tagNames?: string[] }) =>
    request<unknown>(token, `/athletes/${athleteId}`, json("PATCH", changes)),

  updateCoach: (token: string, coachId: string, changes: { specialty?: string; bio?: string; tagNames?: string[] }) =>
    request<unknown>(token, `/coachs/${coachId}`, json("PATCH", changes)),

  // Public endpoint: the update endpoints only accept tags that already exist
  listTags: (token: string) => request<ProfileTag[]>(token, "/tags"),
};
