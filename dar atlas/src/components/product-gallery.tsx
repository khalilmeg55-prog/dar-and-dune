'use client';

import { useState } from 'react';

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const list = images.length > 0 ? images : [];

  return (
    <div>
      <div className="arch-frame relative aspect-square overflow-hidden border border-ink/10 bg-sand-100">
        {list[active] ? (
          <img src={list[active]} alt={alt} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center px-8 text-center font-serif text-xl text-ink-muted">
            {alt}
          </div>
        )}
      </div>
      {list.length > 1 ? (
        <div className="mt-3 flex gap-2.5">
          {list.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition ${
                active === index ? 'border-clay-500' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={`${alt} ${index + 1}`}
            >
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
