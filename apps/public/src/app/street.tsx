import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { CategoryIcon } from './aviso/category-icon';

// Where each problem is in the drawing, in percent of its width and height.
const SPOTS = [
  { slug: 'lighting', x: 15, y: 17 },
  { slug: 'noise', x: 41, y: 55 },
  { slug: 'green_areas', x: 81, y: 21 },
  { slug: 'cleaning', x: 29, y: 87 },
  { slug: 'traffic', x: 65, y: 39 },
  { slug: 'streets', x: 82, y: 91 },
];

/** A street at dusk. Touching what is broken starts a report of that kind. */
export async function Street() {
  const t = await getTranslations('home');
  const categoryName = await getTranslations('categories');

  return (
    <div className="flex flex-col gap-3">
      <p className="mx-auto w-full max-w-4xl text-lg font-semibold text-[#ffc94d]" id="pick">{t('pick')}</p>
      <div className="relative">
        <Scene />
        {/* Over the drawing from tablet up; a grid of buttons below it on phones. */}
        <ul aria-labelledby="pick" className="grid grid-cols-2 gap-2 py-3 sm:static sm:block sm:p-0">
          {SPOTS.map((spot) => (
            <li
              key={spot.slug}
              style={{ '--x': `${spot.x}%`, '--y': `${spot.y}%` } as CSSProperties}
              className="sm:absolute sm:top-(--y) sm:left-(--x) sm:-translate-x-1/2 sm:-translate-y-1/2"
            >
              <Link
                href={`/aviso?categoria=${spot.slug}`}
                className="flex min-h-12 items-center gap-2 rounded-md border-2 border-[#0b1630] bg-white px-3 py-2 text-sm font-semibold whitespace-nowrap text-ink transition-transform duration-150 hover:-translate-y-0.5 hover:text-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94d] active:scale-[0.97] max-sm:h-full max-sm:whitespace-normal"
              >
                <span className="text-primary"><CategoryIcon slug={spot.slug} /></span>
                {categoryName(spot.slug)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const WINDOWS: [number, number][] = [
  [62, 190], [92, 190], [62, 225], [255, 130], [285, 130], [315, 165], [255, 200], [285, 235],
  [455, 180], [485, 180], [515, 215], [455, 250], [610, 150], [640, 185], [610, 220],
];

function Scene() {
  return (
    <svg aria-hidden="true" viewBox="0 0 800 420" className="block w-full">
      <circle cx="420" cy="62" r="28" fill="#fdf3d8" />
      {/* Far and near buildings */}
      <path d="M0 300V150h90v40h60v-90h70v120h170v-70h80v50h90v-90h80v60h60v-40h100v170z" fill="#ffffff" opacity=".08" />
      <path d="M40 320V170h110v150zM230 320V105h120v215zM430 320V155h130v165zM590 320V125h90v195z" fill="#0b1630" opacity=".55" />
      {WINDOWS.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="14" height="18" rx="2" fill={i % 4 === 0 ? '#ffc94d' : '#ffffff'} opacity={i % 4 === 0 ? 0.9 : 0.18} />
      ))}
      {/* Pavement and road */}
      <rect y="320" width="800" height="34" fill="#c9ced8" />
      <rect y="354" width="800" height="66" fill="#2b3242" />
      {[20, 120, 220, 320, 420, 520, 720].map((x) => <rect key={x} x={x} y="385" width="50" height="6" rx="3" fill="#fff" opacity=".55" />)}
      {/* Crossing */}
      {[362, 378, 394, 410].map((y) => <rect key={y} x="590" y={y - 4} width="70" height="8" fill="#fff" opacity=".85" />)}
      {/* The street light that flickers */}
      <g>
        <path className="lamp" d="M112 126l-52 194h120z" fill="#ffc94d" opacity=".22" />
        <path d="M150 320V120q0-12-12-12h-18" fill="none" stroke="#0b1630" strokeWidth="8" strokeLinecap="round" />
        <path d="M100 108h26l-4 18h-18z" fill="#0b1630" />
        <circle className="lamp" cx="113" cy="126" r="7" fill="#ffc94d" />
      </g>
      {/* Bar terrace with music */}
      <path d="M300 268h80l-10-18h-60z" fill="#ffc94d" />
      <path d="M340 268v52M320 300h40" stroke="#0b1630" strokeWidth="5" />
      <path d="M392 222v-30l18-5v30" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="386" cy="223" r="7" fill="#fff" />
      <circle cx="404" cy="218" r="7" fill="#fff" />
      {/* Overflowing bin */}
      <path d="M205 280h62l-7 44h-48z" fill="#2f8f63" />
      <rect x="200" y="272" width="72" height="10" rx="4" fill="#20694a" />
      <circle cx="222" cy="270" r="11" fill="#d9dde5" />
      <circle cx="246" cy="266" r="14" fill="#aeb5c2" />
      <circle cx="280" cy="318" r="9" fill="#d9dde5" />
      {/* Traffic light and car */}
      <path d="M572 320V232" stroke="#0b1630" strokeWidth="7" />
      <rect x="560" y="196" width="24" height="54" rx="8" fill="#0b1630" />
      <circle cx="572" cy="210" r="6" fill="#ff6b5e" />
      <circle cx="572" cy="234" r="6" fill="#fff" opacity=".2" />
      <path d="M430 372q6-30 30-30h44q22 0 36 22l20 6v20H430z" fill="#ffc94d" />
      <circle cx="458" cy="391" r="11" fill="#0b1630" />
      <circle cx="534" cy="391" r="11" fill="#0b1630" />
      {/* Tree with a fallen branch */}
      <path d="M700 320v-90" stroke="#5a3d2b" strokeWidth="12" />
      <circle cx="698" cy="208" r="48" fill="#2f8f63" />
      <circle cx="734" cy="236" r="30" fill="#20694a" />
      <path d="M712 318l58-14m-30 7l14-18" stroke="#5a3d2b" strokeWidth="6" strokeLinecap="round" />
      {/* Hole in the pavement */}
      <ellipse cx="640" cy="340" rx="34" ry="8" fill="#39404f" />
    </svg>
  );
}
