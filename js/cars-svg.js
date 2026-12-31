/* ============================================================
   Faris Car Rentals Site — Bespoke Studio Vector Car Profiles
   Clean, resolution-independent side-profile illustrations.
   ============================================================ */

window.renderCarSvg = function renderCarSvg(car) {
  const uid = car.id.replace(/[^a-zA-Z0-9]/g, "");
  const c1 = car.colorLight;
  const c2 = car.colorPrimary;
  const c3 = car.colorDark;

  const wheels = (wx1, wx2, r = 27) => `
    <g>
      <circle cx="${wx1}" cy="150" r="${r}" fill="#141920"/>
      <circle cx="${wx1}" cy="150" r="${r - 7}" fill="#C8D1DC"/>
      <circle cx="${wx1}" cy="150" r="${r - 12}" fill="#232B36"/>
      <circle cx="${wx1}" cy="150" r="6" fill="#DCE4ED"/>
      <line x1="${wx1}" y1="${150 - (r - 8)}" x2="${wx1}" y2="${150 + (r - 8)}" stroke="#E6ECF2" stroke-width="2.4"/>
      <line x1="${wx1 - (r - 8)}" y1="150" x2="${wx1 + (r - 8)}" y2="150" stroke="#E6ECF2" stroke-width="2.4"/>
      <line x1="${wx1 - 13}" y1="${150 - 13}" x2="${wx1 + 13}" y2="${150 + 13}" stroke="#E6ECF2" stroke-width="2"/>
      <line x1="${wx1 + 13}" y1="${150 - 13}" x2="${wx1 - 13}" y2="${150 + 13}" stroke="#E6ECF2" stroke-width="2"/>

      <circle cx="${wx2}" cy="150" r="${r}" fill="#141920"/>
      <circle cx="${wx2}" cy="150" r="${r - 7}" fill="#C8D1DC"/>
      <circle cx="${wx2}" cy="150" r="${r - 12}" fill="#232B36"/>
      <circle cx="${wx2}" cy="150" r="6" fill="#DCE4ED"/>
      <line x1="${wx2}" y1="${150 - (r - 8)}" x2="${wx2}" y2="${150 + (r - 8)}" stroke="#E6ECF2" stroke-width="2.4"/>
      <line x1="${wx2 - (r - 8)}" y1="150" x2="${wx2 + (r - 8)}" y2="150" stroke="#E6ECF2" stroke-width="2.4"/>
      <line x1="${wx2 - 13}" y1="${150 - 13}" x2="${wx2 + 13}" y2="${150 + 13}" stroke="#E6ECF2" stroke-width="2"/>
      <line x1="${wx2 + 13}" y1="${150 - 13}" x2="${wx2 - 13}" y2="${150 + 13}" stroke="#E6ECF2" stroke-width="2"/>
    </g>
  `;

  let bodyMarkup = "";

  if (car.bodyType === "suv") {
    bodyMarkup = `
      <path d="M50 144 L48 112 C48 99 58 92 78 88 L128 83 L172 50 C182 43 196 41 224 41 L322 41 C340 41 352 46 361 59 L382 88 L402 96 C410 99 414 108 414 120 L414 142 C414 146 410 150 403 150 L58 150 C52 150 50 148 50 144 Z" fill="url(#body-${uid})" stroke="rgba(14,20,27,0.12)" stroke-width="1"/>
      <path d="M148 84 L180 54 C188 49 198 48 218 48 L318 48 C332 48 342 52 349 62 L366 84 Z" fill="url(#glass-${uid})"/>
      <line x1="258" y1="48" x2="254" y2="85" stroke="#1E2733" stroke-width="6"/>
      <line x1="316" y1="48" x2="321" y2="85" stroke="#1E2733" stroke-width="4"/>
      <path d="M54 146 L408 146" stroke="#1E2530" stroke-width="6" stroke-linecap="round"/>
      <path d="M138 114 L344 114" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
      <path d="M52 106 L88 100 C92 100 94 104 90 108 L54 113 Z" fill="#FFFFFF" opacity="0.92"/>
      <path d="M396 98 L412 102 L412 114 L394 112 Z" fill="#D93848"/>
      <rect x="200" y="96" width="16" height="4" rx="2" fill="rgba(20,27,36,0.38)"/>
      <rect x="282" y="96" width="16" height="4" rx="2" fill="rgba(20,27,36,0.38)"/>
      <path d="M84 150 A33 33 0 0 1 150 150 Z" fill="#18202A"/>
      <path d="M306 150 A33 33 0 0 1 372 150 Z" fill="#18202A"/>
      ${wheels(117, 339, 28)}
    `;
  } else if (car.bodyType === "mpv") {
    bodyMarkup = `
      <path d="M46 144 L44 114 C44 96 56 80 86 64 L132 42 C142 38 156 36 180 36 L368 36 C388 36 402 44 406 60 L414 106 L414 142 C414 147 410 150 404 150 L54 150 C49 150 46 148 46 144 Z" fill="url(#body-${uid})" stroke="rgba(14,20,27,0.12)" stroke-width="1"/>
      <path d="M108 79 L144 47 C152 44 162 43 182 43 L370 43 C384 43 394 49 396 60 L400 84 L108 84 Z" fill="url(#glass-${uid})"/>
      <line x1="202" y1="43" x2="200" y2="85" stroke="#18202A" stroke-width="5"/>
      <line x1="292" y1="43" x2="292" y2="85" stroke="#18202A" stroke-width="5"/>
      <line x1="352" y1="43" x2="352" y2="85" stroke="#18202A" stroke-width="4"/>
      <path d="M52 108 L406 108" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
      <rect x="48" y="96" width="38" height="8" rx="3" fill="#F8FAFC"/>
      <rect x="404" y="64" width="8" height="38" rx="3" fill="#DC3545"/>
      <rect x="214" y="96" width="18" height="4" rx="2" fill="rgba(255,255,255,0.45)"/>
      <path d="M84 150 A33 33 0 0 1 150 150 Z" fill="#141920"/>
      <path d="M312 150 A33 33 0 0 1 378 150 Z" fill="#141920"/>
      ${wheels(117, 345, 28)}
    `;
  } else if (car.bodyType === "hatchback") {
    bodyMarkup = `
      <path d="M62 144 L60 116 C60 101 72 93 96 90 L146 86 L186 52 C196 46 212 44 236 44 L318 44 C338 44 352 52 362 68 L382 100 L394 114 C398 119 400 128 398 142 C397 147 393 150 386 150 L72 150 C65 150 62 148 62 144 Z" fill="url(#body-${uid})" stroke="rgba(14,20,27,0.12)" stroke-width="1"/>
      <path d="M164 87 L194 55 C202 51 214 50 232 50 L312 50 C328 50 340 56 348 69 L360 88 Z" fill="url(#glass-${uid})"/>
      <line x1="258" y1="50" x2="255" y2="88" stroke="#18202A" stroke-width="5"/>
      <path d="M138 116 L342 110" stroke="rgba(255,255,255,0.42)" stroke-width="2" stroke-linecap="round"/>
      <path d="M64 108 L100 102 C104 103 105 108 100 112 L66 116 Z" fill="#FFFFFF" opacity="0.95"/>
      <path d="M368 92 L384 96 L388 108 L370 106 Z" fill="#E03140"/>
      <rect x="208" y="98" width="15" height="4" rx="2" fill="rgba(255,255,255,0.5)"/>
      <rect x="282" y="96" width="15" height="4" rx="2" fill="rgba(255,255,255,0.5)"/>
      <path d="M96 150 A31 31 0 0 1 158 150 Z" fill="#141920"/>
      <path d="M294 150 A31 31 0 0 1 356 150 Z" fill="#141920"/>
      ${wheels(127, 325, 26)}
    `;
  } else {
    // Sedan & Luxury Sports Sedan
    const low = car.bodyType === "coupe";
    bodyMarkup = `
      <path d="M44 144 L42 118 C42 104 54 96 78 93 L144 88 L194 ${low ? 56 : 53} C208 ${low ? 48 : 46} 226 46 254 46 L308 46 C332 46 350 56 368 78 L384 92 L408 98 C416 101 418 110 418 124 L416 144 C416 148 412 150 406 150 L54 150 C48 150 44 148 44 144 Z" fill="url(#body-${uid})" stroke="rgba(14,20,27,0.12)" stroke-width="1"/>
      <path d="M162 88 L200 ${low ? 59 : 57} C212 53 226 52 250 52 L304 52 C324 52 340 60 354 79 L358 88 Z" fill="url(#glass-${uid})"/>
      <line x1="258" y1="52" x2="254" y2="89" stroke="#18202A" stroke-width="5"/>
      <path d="M132 116 L354 109" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
      <path d="M48 110 L92 104 C96 105 96 110 92 113 L50 118 Z" fill="#F8FAFC"/>
      <path d="M396 102 L416 106 L415 116 L392 114 Z" fill="#E03140"/>
      <rect x="206" y="98" width="16" height="4" rx="2" fill="rgba(255,255,255,0.45)"/>
      <rect x="284" y="97" width="16" height="4" rx="2" fill="rgba(255,255,255,0.45)"/>
      <path d="M84 150 A31 31 0 0 1 146 150 Z" fill="#141920"/>
      <path d="M312 150 A31 31 0 0 1 374 150 Z" fill="#141920"/>
      ${wheels(115, 343, 27)}
    `;
  }

  return `
    <svg viewBox="0 0 460 190" role="img" aria-label="${car.brand} ${car.model} in ${car.colorName}">
      <defs>
        <linearGradient id="body-${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="52%" stop-color="${c2}"/>
          <stop offset="100%" stop-color="${c3}"/>
        </linearGradient>
        <linearGradient id="glass-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#36485E"/>
          <stop offset="45%" stop-color="#1A2431"/>
          <stop offset="100%" stop-color="#273447"/>
        </linearGradient>
        <radialGradient id="shadow-${uid}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(14,20,27,0.34)"/>
          <stop offset="70%" stop-color="rgba(14,20,27,0.12)"/>
          <stop offset="100%" stop-color="rgba(14,20,27,0)"/>
        </radialGradient>
      </defs>
      <ellipse cx="230" cy="176" rx="196" ry="11" fill="url(#shadow-${uid})"/>
      ${bodyMarkup}
    </svg>
  `;
};
