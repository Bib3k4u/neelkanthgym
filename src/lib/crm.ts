import { cacheLife } from "next/cache";
import { branches, ownerPhoto, trainersByBranch, type Trainer } from "@/lib/gym";

/**
 * Content kept in the gym's CRM: the team, the gallery and notices.
 *
 * It is read on the server only (never from the browser), with a shared key that stays in the
 * server environment: CRM_API_URL and CRM_WEBSITE_KEY. When either is missing, or the CRM is
 * unreachable, these helpers return null and the page falls back to what is in lib/gym.ts.
 */

type TeamMember = {
  name: string;
  title?: string | null;
  bio?: string | null;
  photo?: string | null;
  photoLarge?: string | null;
  owner: boolean;
};
export type GalleryImage = {
  urls: { thumb: string; medium: string; full: string };
  caption?: string | null;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
  location?: string | null;
};
export type Notice = {
  id: string;
  title: string;
  body?: string | null;
  kind: "INFO" | "CLOSURE" | "HOLIDAY" | "OFFER";
  startsOn?: string | null;
  endsOn?: string | null;
  location?: string | null;
};

/** The CRM identifies branches by code; the site by slug. */
const branchCodes: Record<string, string> = { "laxmi-nagar": "LNX", "madhu-vihar": "MDV" };

async function crm<T>(path: string, timeoutMs = 6000): Promise<T | null> {
  const base = process.env.CRM_API_URL?.replace(/\/+$/, "");
  const key = process.env.CRM_WEBSITE_KEY;
  if (!base || !key) {
    return null;
  }
  try {
    const res = await fetch(`${base}${path}`, {
      headers: { "X-Website-Key": key, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

async function team(code: string): Promise<TeamMember[] | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const data = await crm<{ team: TeamMember[] }>(`/api/v1/public/team?location=${code}`);
  return data?.team ?? null;
}

export async function getGallery(): Promise<GalleryImage[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const data = await crm<{ images: GalleryImage[] }>("/api/v1/public/gallery");
  return data?.images ?? [];
}

/**
 * Notices are read fresh on every visit (not cached) so a notice taken down in the CRM disappears at once.
 * Call this only inside a <Suspense> boundary.
 */
export async function getNotices(): Promise<Notice[]> {
  const data = await crm<{ notices: Notice[] }>("/api/v1/public/notices", 3000);
  return data?.notices ?? [];
}

export type Owner = { name: string; title: string; bio?: string; photo: string | null };
export type TeamContent = { owner: Owner | null; trainersByBranch: Record<string, Trainer[]> };

/** The owner and each branch's coaches from the CRM, falling back to lib/gym.ts for anything unavailable. */
export async function getTeamContent(): Promise<TeamContent> {
  const byBranch: Record<string, Trainer[]> = {};
  let owner: Owner | null = null;
  for (const branch of branches) {
    const members = await team(branchCodes[branch.id] ?? "");
    if (!members) {
      byBranch[branch.id] = trainersByBranch[branch.id] ?? [];
      continue;
    }
    const o = members.find((m) => m.owner);
    if (o && !owner) {
      owner = {
        name: o.name,
        title: o.title || "Owner, Neelkanth Gym",
        bio: o.bio || undefined,
        photo: o.photoLarge || o.photo || ownerPhoto,
      };
    }
    byBranch[branch.id] = members
      .filter((m) => !m.owner)
      .map((m) => ({ name: m.name, role: m.title || undefined, photo: m.photoLarge || m.photo || undefined }));
  }
  return { owner, trainersByBranch: byBranch };
}
