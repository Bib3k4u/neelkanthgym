"use client";

import Image from "next/image";
import { Images } from "lucide-react";
import { useState } from "react";

export type GalleryTile = { thumb: string; medium: string; full: string; alt: string; caption?: string };
export type GalleryGroup = { id: string; name: string; images: GalleryTile[] };

type Shape = { span: string; src: "thumb" | "medium" };
const big: Shape = { span: "col-span-2 row-span-2", src: "medium" };
const tall: Shape = { span: "row-span-2", src: "medium" };
const wide: Shape = { span: "col-span-2", src: "medium" };
const banner: Shape = { span: "col-span-2 lg:col-span-4", src: "medium" };
const sq: Shape = { span: "", src: "thumb" };

/**
 * A repeating 4x4 block of nine tiles, so the grid reads as a mosaic: one big square, tall ones,
 * wide ones and small squares. `grid-flow-dense` lets later tiles fill any gap an earlier one leaves.
 */
const block: Shape[] = [big, tall, sq, sq, tall, sq, wide, wide, sq];

/** What to do with the last few photos so the final rows are filled exactly, never ragged. */
const tails: Shape[][] = [
  [],
  [banner],
  [wide, wide],
  [big, tall, tall],
  [sq, sq, sq, sq],
  [big, sq, sq, sq, sq],
  [wide, wide, sq, sq, sq, sq],
  [big, sq, sq, sq, sq, wide, wide],
  [big, tall, tall, big, sq, sq, sq, sq],
];

function shapeFor(index: number, total: number): Shape {
  const full = total - (total % block.length);
  return index < full ? block[index % block.length] : tails[total - full][index - full];
}

export function GalleryTabs({ groups }: { groups: GalleryGroup[] }) {
  const [active, setActive] = useState(0);
  const group = groups[active] ?? groups[0];
  if (!group) {
    return null;
  }
  return (
    <div>
      {groups.length > 1 && (
        <div className="mb-8 flex flex-wrap items-center gap-3" role="tablist" aria-label="Gallery branch">
          {groups.map((g, i) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`min-h-11 rounded-full border px-5 text-sm font-semibold transition ${i === active ? "border-accent bg-accent text-ink" : "border-line text-muted hover:text-foreground"}`}
            >
              {g.name}
            </button>
          ))}
          <span className="text-sm text-muted">{group.images.length} photos</span>
        </div>
      )}
      <ul
        key={group.id}
        className="grid auto-rows-[9rem] grid-flow-dense grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:gap-4 lg:auto-rows-[14rem] lg:grid-cols-4"
      >
        {group.images.map((img, i) => {
          const shape = shapeFor(i, group.images.length);
          return (
            <li key={`${img.full}-${i}`} className={`${shape.span} group relative isolate overflow-hidden rounded-2xl border border-line bg-black/30`}>
              <a href={img.full} target="_blank" rel="noopener noreferrer" aria-label={`Open photo: ${img.caption ?? img.alt}`} className="block size-full">
                <Image
                  src={img[shape.src]}
                  alt={img.alt}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {img.caption && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-3 pt-8 pb-2.5 text-xs font-medium text-white sm:px-4 sm:text-sm">
                    {img.caption}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The mosaic's outline, shown until the first photos are uploaded. */
export function GalleryPlaceholder() {
  const total = 5;
  return (
    <ul className="grid auto-rows-[9rem] grid-flow-dense grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:gap-4 lg:auto-rows-[14rem] lg:grid-cols-4">
      {Array.from({ length: total }, (_, i) => (
        <li
          key={i}
          className={`${shapeFor(i, total).span} relative grid place-items-center overflow-hidden rounded-2xl border border-dashed border-line bg-glass`}
        >
          <Images className="size-8 text-foreground/25" strokeWidth={1.2} aria-hidden="true" />
          {i === 0 && <span className="absolute bottom-4 left-4 text-sm text-muted">Gym photos coming soon</span>}
        </li>
      ))}
    </ul>
  );
}
