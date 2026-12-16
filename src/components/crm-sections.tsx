import Image from "next/image";
import { Megaphone, UserRound } from "lucide-react";
import { GalleryTabs, type GalleryGroup, type GalleryTile } from "@/components/gallery-client";
import { TrainerGrid } from "@/components/site-client";
import { heading, SectionLabel, serif, wrap } from "@/components/ui";
import { branches, ownerPhoto } from "@/lib/gym";
import { getGallery, getNotices, getTeamContent, type Notice } from "@/lib/crm";

/** Server components that show what the gym keeps in its CRM (team, gallery, notices). */

const kindStyle: Record<Notice["kind"], { label: string; className: string }> = {
  CLOSURE: { label: "Closed", className: "bg-red-500 text-white" },
  HOLIDAY: { label: "Holiday", className: "bg-amber-400 text-ink" },
  OFFER: { label: "Offer", className: "bg-accent text-ink" },
  INFO: { label: "Notice", className: "bg-foreground/15 text-foreground" },
};

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const when = (iso?: string | null) => (iso ? day.format(new Date(`${iso}T00:00:00Z`)) : null);
const branchIdByCode: Record<string, string> = { LNX: "laxmi-nagar", MDV: "madhu-vihar" };
const branchName = (code?: string | null) =>
  code ? (branches.find((b) => b.id === branchIdByCode[code])?.name ?? null) : null;

export async function NoticeBanner() {
  const notices = (await getNotices()).slice(0, 3);
  if (notices.length === 0) {
    return null;
  }
  return (
    <section aria-label="Notices from the gym" className="border-b border-line bg-surface">
      <ul className={`${wrap} divide-y divide-line`}>
        {notices.map((n) => {
          const style = kindStyle[n.kind] ?? kindStyle.INFO;
          const from = when(n.startsOn);
          const to = when(n.endsOn);
          const dates = from && to && from !== to ? `${from} – ${to}` : (from ?? to);
          const place = branchName(n.location);
          return (
            <li key={n.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4">
              <span className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase ${style.className}`}>
                <Megaphone className="size-3.5" aria-hidden="true" />
                {style.label}
              </span>
              <div className="min-w-0 text-sm leading-relaxed">
                <p className="font-semibold">
                  {n.title}
                  {(dates || place) && (
                    <span className="ml-2 font-normal text-muted">
                      {[place, dates].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </p>
                {n.body && <p className="mt-0.5 whitespace-pre-line text-foreground/80">{n.body}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export async function GallerySection() {
  const all = await getGallery();
  if (all.length === 0) {
    return null;
  }
  const tile = (img: (typeof all)[number]): GalleryTile => ({
    thumb: img.urls.thumb,
    medium: img.urls.medium,
    full: img.urls.full,
    alt: img.altText || img.caption || "Neelkanth Gym",
    caption: img.caption || undefined,
  });
  // Each branch gets its own photos, plus the ones the gym marked for every branch.
  const shared = all.filter((i) => !i.location).map(tile);
  const groups: GalleryGroup[] = branches
    .map((b) => ({
      id: b.id,
      name: b.name,
      images: [...all.filter((i) => i.location && branchIdByCode[i.location] === b.id).map(tile), ...shared].slice(0, 18),
    }))
    .filter((g) => g.images.length > 0);
  if (groups.length === 0) {
    return null;
  }
  // Only shared photos: no tabs needed.
  const onlyShared = groups.every((g) => g.images.length === shared.length);
  return (
    <section id="gallery" className={`${wrap} pt-2 pb-16 lg:pb-20`}>
      <div className="reveal mb-10 lg:mb-12">
        <SectionLabel>INSIDE NEELKANTH</SectionLabel>
        <h2 className={heading}>
          LIFE AT THE <span className={`${serif} text-[0.85em]`}>gym.</span>
        </h2>
      </div>
      <GalleryTabs groups={onlyShared ? [{ id: "all", name: "Gallery", images: shared.slice(0, 18) }] : groups} />
    </section>
  );
}

export async function TeamSection() {
  const { owner, trainersByBranch } = await getTeamContent();
  const name = owner?.name ?? "Rajat Kr Sharma";
  const title = owner?.title ?? "Owner, Neelkanth Gym";
  const bio =
    owner?.bio ??
    "A neighbourhood gym with a simple purpose: give you the space, the support, and the confidence to keep getting stronger.";
  const photo = owner ? owner.photo : ownerPhoto;
  return (
    <>
      <div className="reveal reveal-scale glass mb-10 grid items-center gap-8 rounded-3xl p-5 sm:p-6 md:grid-cols-[280px_1fr] md:gap-10 lg:mb-14 lg:grid-cols-[340px_1fr] lg:p-8">
        <div className="relative isolate aspect-[2/3] w-full overflow-hidden rounded-2xl border border-line bg-black/30">
          {photo ? (
            <Image
              src={photo}
              alt={`${name}, owner of Neelkanth Gym`}
              fill
              unoptimized={photo.startsWith("https://")}
              sizes="(max-width: 768px) 100vw, 340px"
              className="object-cover object-top"
            />
          ) : (
            <>
              <span className="absolute top-6 left-4 font-heading text-[220px] leading-none font-semibold text-foreground/5" aria-hidden="true">
                {name[0]}
              </span>
              <UserRound className="absolute inset-x-0 bottom-6 mx-auto size-52 text-foreground/25" strokeWidth={0.7} aria-hidden="true" />
              <span className="absolute bottom-4 left-4 text-xs text-muted">Owner photo coming soon</span>
            </>
          )}
        </div>
        <div>
          <span className="inline-flex rounded-full bg-accent px-4 py-1.5 text-xs font-bold tracking-widest text-ink">
            OWNER &amp; FOUNDER
          </span>
          <h3 className="mt-5 font-heading text-5xl leading-none font-semibold tracking-tight sm:text-6xl">{name}</h3>
          <p className="mt-2 text-sm text-muted">{title}</p>
          <p className="mt-6 max-w-xl text-lg leading-relaxed whitespace-pre-line text-foreground/80">{bio}</p>
        </div>
      </div>
      <TrainerGrid trainersByBranch={trainersByBranch} />
    </>
  );
}
