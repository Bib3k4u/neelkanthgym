import type React from "react";
import Image from "next/image";
import { Megaphone, UserRound } from "lucide-react";
import { GalleryPlaceholder, GalleryTabs, type GalleryGroup, type GalleryTile } from "@/components/gallery-client";
import { TrainerGrid } from "@/components/site-client";
import { serif } from "@/components/ui";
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

/** Live notices as paper notes pinned with a red pin on the hero. Nothing at all is drawn when there are none. */
export async function NoticeBoard() {
  const notices = (await getNotices()).slice(0, 2);
  if (notices.length === 0) {
    return null;
  }
  // Notices are shown in full. On a large screen they float over the hero's right side, so a second note
  // is only added there when both are short; phones and tablets always show both, stacked above the headline.
  const compact = notices.every((n) => (n.body?.length ?? 0) <= 90);
  return (
    <aside
      aria-label="Notices from the gym"
      className="px-5 pt-7 pb-1 sm:px-8 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-6 lg:z-10 lg:px-0 lg:pt-0 lg:pb-0"
    >
      <div className="mx-auto flex w-full max-w-[1360px] justify-center lg:justify-end lg:px-10">
        <ul className="pointer-events-auto flex w-full max-w-sm flex-col gap-6 lg:w-[19rem]">
          {notices.map((n, i) => {
            const style = kindStyle[n.kind] ?? kindStyle.INFO;
            const from = when(n.startsOn);
            const to = when(n.endsOn);
            const dates = from && to && from !== to ? `${from} – ${to}` : (from ?? to);
            const place = branchName(n.location);
            const tilt = i % 2 === 0 ? -1.6 : 1.4;
            return (
              <li
                key={n.id}
                className={`note-drop ${i > 0 ? (compact ? "lg:hidden [@media(min-width:1024px)_and_(min-height:900px)]:block" : "lg:hidden") : ""}`}
                style={{ "--d": `${900 + i * 250}ms`, "--r0": `${tilt * 5}deg` } as React.CSSProperties}
              >
                <div
                  className="note-sway relative"
                  style={{ "--r": `${tilt}deg`, "--sd": `${1.8 + i * 0.9}s` } as React.CSSProperties}
                >
                  <span aria-hidden="true" className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                    <span className="block size-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffb4aa_0,#e11d1d_42%,#6e0a0a_100%)] shadow-[0_6px_8px_rgba(0,0,0,0.5),inset_0_-2px_3px_rgba(0,0,0,0.35)]" />
                  </span>
                  <div className="relative overflow-hidden rounded-[3px] bg-[linear-gradient(180deg,#fffbf0_0%,#f6ecd0_100%)] px-5 pt-7 pb-5 text-[#1c1917] shadow-[0_18px_30px_-12px_rgba(0,0,0,0.65),0_2px_0_rgba(255,255,255,0.4)_inset] after:absolute after:right-0 after:bottom-0 after:size-7 after:bg-[linear-gradient(135deg,transparent_50%,rgba(0,0,0,0.14)_50%)] after:content-['']">
                    <span className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[10px] font-extrabold tracking-[0.16em] uppercase ${style.className}`}>
                      <Megaphone className="size-3" aria-hidden="true" />
                      {style.label}
                    </span>
                    <h3 className="mt-2.5 font-heading text-2xl leading-[1.05] font-semibold tracking-tight">{n.title}</h3>
                    {n.body && <p className="mt-2 text-sm leading-snug break-words whitespace-pre-line text-[#44403c]">{n.body}</p>}
                    {(dates || place) && (
                      <p className="mt-3 border-t border-dashed border-[#a8a29e]/70 pt-2 text-xs font-semibold text-[#78716c]">
                        {[place, dates].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

/** The photo mosaic inside "A different kind of gym". Shows placeholders until the gym uploads photos. */
export async function GallerySection() {
  const all = await getGallery();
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
  // Only shared photos: no tabs needed.
  const onlyShared = groups.every((g) => g.images.length === shared.length);
  return (
    <div id="gallery" className="mt-16 lg:mt-24">
      <div className="reveal mb-8 flex flex-col justify-between gap-3 lg:mb-10 lg:flex-row lg:items-end">
        <h3 className="font-heading text-4xl leading-none font-semibold tracking-tight uppercase sm:text-5xl">
          Life at the <span className={`${serif} text-[0.9em]`}>gym.</span>
        </h3>
        <p className="text-sm tracking-[0.14em] text-muted uppercase">Inside Neelkanth · both branches</p>
      </div>
      {groups.length === 0 ? (
        <GalleryPlaceholder />
      ) : (
        <GalleryTabs groups={onlyShared ? [{ id: "all", name: "Gallery", images: shared.slice(0, 18) }] : groups} />
      )}
    </div>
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
