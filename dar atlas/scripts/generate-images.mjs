import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = join(process.cwd(), 'public', 'images', 'products');
mkdirSync(outDir, { recursive: true });

const W = 800;

function frame(bg, arch, accent, inner) {
  return `
  <defs>
    <pattern id="zellige" width="80" height="80" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="${accent}" stroke-opacity="0.10" stroke-width="2">
        <rect x="26" y="26" width="28" height="28" transform="rotate(45 40 40)"/>
        <rect x="26" y="26" width="28" height="28"/>
      </g>
    </pattern>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.25"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0.08"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${W}" fill="${bg}"/>
  <rect width="${W}" height="${W}" fill="url(#zellige)"/>
  <path d="M188 664 L188 332 A212 212 0 0 1 612 332 L612 664 Z" fill="${arch}" stroke="${accent}" stroke-opacity="0.28" stroke-width="3"/>
  <path d="M204 664 L204 336 A196 196 0 0 1 596 336 L596 664 Z" fill="none" stroke="${accent}" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="2 7"/>
  <path d="M188 664 L612 664" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
  <g>${inner}</g>
  <g transform="translate(400 726)" fill="${accent}" fill-opacity="0.55">
    <path d="M0 -10 L2.9 -2.9 L10 0 L2.9 2.9 L0 10 L-2.9 2.9 L-10 0 L-2.9 -2.9 Z"/>
  </g>`;
}

function svg(bg, arch, accent, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">
  ${frame(bg, arch, accent, `<ellipse cx="400" cy="606" rx="170" ry="18" fill="${accent}" opacity="0.12"/>${inner}`)}
</svg>`;
}

const designs = {
  'tapis-berbere': () => svg('#EEE2CF', '#F6EEDF', '#8E3B2C', `
    <g transform="rotate(-2 400 440)">
      <rect x="282" y="268" width="236" height="330" rx="8" fill="#8E3B2C"/>
      <rect x="298" y="284" width="204" height="298" rx="4" fill="#B8503C"/>
      <g stroke="#EBD5A9" stroke-width="3" fill="none">
        <path d="M298 284 L502 284 M298 582 L502 582"/>
        <path d="M400 320 l34 42 -34 42 -34 -42 Z" fill="#EBD5A9" stroke="none" opacity="0.9"/>
        <path d="M330 430 l22 27 -22 27 -22 -27 Z" fill="#EAC37A"/>
        <path d="M470 430 l22 27 -22 27 -22 -27 Z" fill="#EAC37A"/>
        <path d="M400 470 l26 33 -26 33 -26 -33 Z" fill="none"/>
        <path d="M330 340 c14 14 26 14 40 0 c14 14 26 14 40 0 c14 14 26 14 40 0" opacity="0.8"/>
      </g>
      ${Array.from({ length: 9 }, (_, i) => `<line x1="${316 + i * 21}" y1="598" x2="${316 + i * 21}" y2="622" stroke="#8E3B2C" stroke-width="3" stroke-linecap="round"/>`).join('')}
    </g>`),

  'tagine-artisanal': () => svg('#F3E7D6', '#FAF2E6', '#A24D2B', `
    <ellipse cx="400" cy="580" rx="160" ry="26" fill="#A24D2B" opacity="0.18"/>
    <path d="M270 560 Q400 606 530 560 L512 540 Q400 578 288 540 Z" fill="#8F3F22"/>
    <ellipse cx="400" cy="548" rx="130" ry="20" fill="#C1663C"/>
    <path d="M318 536 Q330 430 400 366 Q470 430 482 536 Q400 566 318 536 Z" fill="#B4552F"/>
    <path d="M318 536 Q330 430 400 366 L400 552 Q352 548 318 536 Z" fill="#C56A42" opacity="0.55"/>
    <path d="M344 500 Q400 524 456 500 M362 450 Q400 468 438 450" stroke="#EDD3AE" stroke-width="3" fill="none" opacity="0.8"/>
    <g fill="#EDD3AE" opacity="0.85">
      <circle cx="400" cy="420" r="5"/><circle cx="372" cy="460" r="4"/><circle cx="428" cy="460" r="4"/>
    </g>
    <rect x="392" y="346" width="16" height="26" rx="6" fill="#8F3F22"/>
    <circle cx="400" cy="338" r="17" fill="#A24D2B"/>
    <circle cx="400" cy="338" r="8" fill="#8F3F22"/>
    <g stroke="#C9A26B" stroke-width="3" fill="none" opacity="0.7">
      <path d="M352 330 c-14 -24 10 -34 0 -58"/>
      <path d="M400 316 c-14 -24 10 -34 0 -58"/>
      <path d="M448 330 c-14 -24 10 -34 0 -58"/>
    </g>`),

  'lanterne-marrakech': () => svg('#EAE2D2', '#F5EFE2', '#B08A35', `
    <line x1="400" y1="212" x2="400" y2="270" stroke="#8A6A24" stroke-width="4"/>
    <circle cx="400" cy="208" r="9" fill="none" stroke="#8A6A24" stroke-width="4"/>
    <path d="M344 300 L456 300 L440 270 L360 270 Z" fill="#C79A3B"/>
    <path d="M336 300 L464 300 L464 316 L336 316 Z" fill="#D9AF55"/>
    <path d="M336 316 L464 316 L482 520 L318 520 Z" fill="#D9AF55" stroke="#8A6A24" stroke-width="3"/>
    <path d="M336 316 L400 316 L400 520 L318 520 Z" fill="#E8C777" opacity="0.6"/>
    <g fill="#FFF4CE" stroke="#8A6A24" stroke-width="2">
      <path d="M400 352 l13 19 22 2 -16 16 4 23 -23 -11 -23 11 4 -23 -16 -16 22 -2 Z"/>
      <path d="M362 430 l9 13 15 1 -11 11 3 16 -16 -8 -16 8 3 -16 -11 -11 15 -1 Z"/>
      <path d="M438 430 l9 13 15 1 -11 11 3 16 -16 -8 -16 8 3 -16 -11 -11 15 -1 Z"/>
    </g>
    <path d="M318 520 L482 520 L470 544 L330 544 Z" fill="#C79A3B"/>
    <path d="M344 544 L352 572 L448 572 L456 544 Z" fill="#8A6A24"/>
    <g stroke="#8A6A24" stroke-width="4" stroke-linecap="round">
      <line x1="352" y1="572" x2="344" y2="592"/><line x1="448" y1="572" x2="456" y2="592"/>
    </g>`),

  'sac-cuir': () => svg('#EDE4D6', '#F7F1E6', '#7C4C22', `
    <path d="M336 372 Q336 292 400 292 Q464 292 464 372" fill="none" stroke="#5F3917" stroke-width="14" stroke-linecap="round"/>
    <path d="M300 386 L500 386 L520 556 Q400 586 280 556 Z" fill="#8B5A2B"/>
    <path d="M300 386 L500 386 L508 466 L292 466 Z" fill="#A76B35"/>
    <path d="M292 466 Q400 498 508 466 L504 500 Q400 530 296 500 Z" fill="#6B421F"/>
    <rect x="380" y="458" width="40" height="30" rx="6" fill="#C79A3B"/>
    <rect x="392" y="466" width="16" height="14" rx="3" fill="#6B421F"/>
    <g stroke="#E8D3B0" stroke-width="2.5" stroke-dasharray="3 7" fill="none" opacity="0.85">
      <path d="M310 404 L490 404"/>
      <path d="M302 480 Q400 510 498 480"/>
    </g>
    <path d="M330 436 q70 18 140 0" stroke="#5F3917" stroke-width="3" fill="none" opacity="0.5"/>`),

  'babouches-cuir': () => svg('#F1E6D8', '#FAF3E8', '#8A3A26', `
    <g transform="rotate(-6 400 470)">
      <path d="M270 520 Q260 476 312 470 L478 440 Q520 432 528 464 Q536 498 494 508 L330 556 Q278 568 270 520 Z" fill="#7E2D2A"/>
      <path d="M270 520 Q284 488 330 482 L470 452 Q500 446 508 468 Q466 490 330 526 Q292 538 270 520 Z" fill="#9C3B34"/>
      <g fill="#E8C36A">
        <circle cx="340" cy="506" r="4"/><circle cx="372" cy="497" r="4"/><circle cx="404" cy="488" r="4"/>
        <circle cx="436" cy="479" r="4"/><circle cx="468" cy="470" r="4"/>
      </g>
    </g>
    <g transform="rotate(4 400 560)" opacity="0.95">
      <path d="M316 586 Q308 548 354 542 L492 518 Q528 512 534 540 Q540 570 504 578 L368 614 Q324 624 316 586 Z" fill="#C99A2E"/>
      <path d="M316 586 Q328 560 366 554 L486 528 Q512 524 518 542 Q482 560 366 590 Q334 600 316 586 Z" fill="#DDB04A"/>
      <g fill="#7E2D2A">
        <circle cx="378" cy="572" r="4"/><circle cx="410" cy="564" r="4"/><circle cx="442" cy="556" r="4"/><circle cx="474" cy="548" r="4"/>
      </g>
    </g>
    <g stroke="#8A6A24" stroke-width="3" fill="none" opacity="0.5">
      <path d="M300 470 q12 -26 34 -30"/>
      <path d="M520 520 q16 22 0 44"/>
    </g>`),

  'bijoux-amber': () => svg('#F4E7DA', '#FBF4EA', '#A66A2E', `
    <path d="M322 320 Q400 430 478 320" fill="none" stroke="#B9A98C" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>
    <g>
      ${[
        [332, 330, 9, '#C1902F'], [352, 360, 11, '#B4552F'], [372, 386, 8, '#E0B25C'],
        [392, 402, 12, '#8E3B2C'], [412, 402, 12, '#C1902F'], [432, 386, 8, '#B4552F'],
        [452, 360, 11, '#E0B25C'], [472, 330, 9, '#8E3B2C']
      ].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#FFF3D8" opacity="0.55"/>`).join('')}
    </g>
    <path d="M400 410 l30 42 -30 42 -30 -42 Z" fill="#C1902F"/>
    <path d="M400 424 l18 28 -18 28 -18 -28 Z" fill="#F3D48B"/>
    <g stroke="#B9A98C" stroke-width="3" fill="none">
      <path d="M320 470 q-18 40 6 62 q22 20 44 0"/><circle cx="326" cy="554" r="16" fill="#B4552F" stroke="none"/>
      <path d="M480 470 q18 40 -6 62 q-22 20 -44 0"/><circle cx="474" cy="554" r="16" fill="#8E3B2C" stroke="none"/>
    </g>
    <g fill="#C1902F"><circle cx="272" cy="420" r="4"/><circle cx="528" cy="420" r="4"/><circle cx="290" cy="380" r="3"/><circle cx="510" cy="380" r="3"/></g>`),

  'panier-palme': () => svg('#EFE6D3', '#F8F2E4', '#9A7434', `
    <path d="M400 246 Q316 250 306 356" fill="none" stroke="#B98F49" stroke-width="16" stroke-linecap="round"/>
    <path d="M400 246 Q484 250 494 356" fill="none" stroke="#B98F49" stroke-width="16" stroke-linecap="round"/>
    <path d="M400 246 Q400 246 400 246" stroke="#8A6A24"/>
    <path d="M300 386 L500 386 L532 574 Q400 612 268 574 Z" fill="#C9A25E"/>
    <path d="M300 386 L500 386 L506 430 L294 430 Z" fill="#DDB871"/>
    <g stroke="#8A6A24" stroke-width="3" opacity="0.55">
      ${Array.from({ length: 7 }, (_, i) => `<path d="M${316 + i * 24} 430 L${292 + i * 32} 588"/>`).join('')}
      ${Array.from({ length: 4 }, (_, i) => `<path d="M284 470 L516 470 M276 512 L524 512 M272 552 L528 552"/>`).join('')}
    </g>
    <path d="M300 386 L296 414 L504 414 L500 386 Z" fill="#B98F49"/>
    <g fill="#A87A23"><circle cx="400" cy="470" r="6"/><circle cx="368" cy="512" r="5"/><circle cx="432" cy="512" r="5"/></g>`),

  'theiere-argent': () => svg('#ECE4D8', '#F7F1E7', '#6E7480', `
    <ellipse cx="400" cy="576" rx="180" ry="30" fill="#9AA0AA" opacity="0.25"/>
    <ellipse cx="400" cy="568" rx="168" ry="26" fill="#B9BEC8"/>
    <ellipse cx="400" cy="562" rx="150" ry="20" fill="#D6DAE0"/>
    <path d="M316 470 Q300 380 400 356 Q500 380 484 470 Q400 520 316 470 Z" fill="#B9BEC8"/>
    <path d="M316 470 Q340 500 400 500 Q460 500 484 470 Q442 446 400 446 Q358 446 316 470 Z" fill="#9AA0AA"/>
    <path d="M400 356 Q400 330 420 316 Q468 288 480 330 Q446 320 432 342 Q420 360 424 372" fill="#A9AFB9"/>
    <path d="M322 388 Q262 396 268 458 Q272 492 318 486" fill="none" stroke="#A9AFB9" stroke-width="16" stroke-linecap="round"/>
    <path d="M400 356 q-10 -18 8 -30" stroke="#9AA0AA" stroke-width="8" fill="none"/>
    <circle cx="410" cy="330" r="12" fill="#8E95A0"/>
    <g stroke="#F1F3F6" stroke-width="4" fill="none" opacity="0.8">
      <path d="M340 400 q20 -18 44 -16"/><path d="M462 420 q-10 20 -34 26"/>
    </g>
    <g fill="#C1902F" opacity="0.9">
      <circle cx="352" cy="452" r="4"/><circle cx="400" cy="466" r="4"/><circle cx="448" cy="452" r="4"/>
    </g>
    <g>
      <path d="M238 528 l10 -34 12 34 Z" fill="#D8C9A8"/>
      <path d="M552 528 l-10 -34 -12 34 Z" fill="#D8C9A8"/>
      <path d="M238 528 q2 24 16 26 q14 -2 16 -26 Z" fill="#C7B58E" opacity="0.9"/>
      <path d="M552 528 q-2 24 -16 26 q-14 -2 -16 -26 Z" fill="#C7B58E" opacity="0.9"/>
    </g>`),

  'vase-ceramique': () => svg('#E7E7DB', '#F1F1E8', '#3E6B6B', `
    <ellipse cx="400" cy="600" rx="120" ry="18" fill="#3E6B6B" opacity="0.15"/>
    <path d="M356 300 L444 300 L436 342 Q500 400 476 512 Q456 596 400 596 Q344 596 324 512 Q300 400 364 342 Z" fill="#4E7D7D"/>
    <path d="M356 300 L400 300 L400 596 Q344 590 324 512 Q300 400 364 342 L356 300 Z" fill="#5E8E8C" opacity="0.55"/>
    <path d="M346 300 L454 300 L450 322 L350 322 Z" fill="#3E6B6B"/>
    <g stroke="#EDE6C9" stroke-width="3" fill="none" opacity="0.9">
      <path d="M330 366 q70 26 140 0"/>
      <path d="M318 442 q82 30 164 0"/>
      <path d="M336 516 q64 26 128 0"/>
    </g>
    <g fill="#EDE6C9" opacity="0.95">
      <path d="M400 396 l14 20 24 2 -18 17 5 24 -25 -12 -25 12 5 -24 -18 -17 24 -2 Z"/>
    </g>
    <g fill="#C1902F">
      <circle cx="352" cy="490" r="4"/><circle cx="448" cy="490" r="4"/><circle cx="400" cy="556" r="4"/>
    </g>`),

  'foulard-safran': () => svg('#F5EADB', '#FCF5EA', '#B47A2A', `
    <path d="M320 286 Q260 400 330 480 Q400 552 380 602" fill="none" stroke="#D89A2E" stroke-width="34" stroke-linecap="round"/>
    <path d="M456 286 Q520 380 452 462 Q392 530 430 608" fill="none" stroke="#C2612F" stroke-width="34" stroke-linecap="round"/>
    <path d="M320 286 Q300 340 316 384" fill="none" stroke="#E9B85A" stroke-width="10" stroke-linecap="round"/>
    <path d="M456 286 Q478 330 470 372" fill="none" stroke="#D98B5A" stroke-width="10" stroke-linecap="round"/>
    <g stroke="#FBF0D8" stroke-width="3" opacity="0.8" fill="none">
      <path d="M306 330 q26 20 30 48 M398 520 q22 40 12 72"/>
      <path d="M468 336 q-20 24 -22 52 M404 518 q-16 42 -2 82"/>
    </g>
    <g fill="#A24D2B" opacity="0.75">
      <circle cx="352" cy="590" r="5"/><circle cx="416" cy="560" r="4"/><circle cx="470" cy="440" r="5"/>
    </g>`),

  'miroir-bois': () => svg('#EEE3D2', '#F8F0E2', '#7A4E2A', `
    <g>
      <path d="M400 262 L486 302 L526 388 L486 474 L400 514 L314 474 L274 388 L314 302 Z" fill="#7A4E2A"/>
      <path d="M400 284 L472 318 L506 390 L472 462 L400 496 L328 462 L294 390 L328 318 Z" fill="#C1902F"/>
      <path d="M400 300 L462 328 L490 390 L462 452 L400 482 L338 452 L310 390 L338 328 Z" fill="#BFD3D2"/>
      <path d="M400 300 L400 482 L338 452 L310 390 L338 328 Z" fill="#E4EEEC" opacity="0.75"/>
      <path d="M340 336 L382 320 L356 380 Z" fill="#FFFFFF" opacity="0.65"/>
      <g fill="#7A4E2A" stroke="#F1DFC0" stroke-width="2">
        ${Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          const x = 400 + Math.cos(a) * 52;
          const y = 390 + Math.sin(a) * 52;
          return `<path d="M${x} ${y - 10} l8 5 8 -5 -2 9 6 7 -10 1 -5 9 -5 -9 -10 -1 6 -7 Z" transform="rotate(${(i * 45)} ${x} ${y})" opacity="0.9"/>`;
        }).join('')}
      </g>
      <circle cx="400" cy="390" r="26" fill="#C1902F"/>
      <circle cx="400" cy="390" r="14" fill="#E9CE8C"/>
      <g stroke="#5F3917" stroke-width="3" opacity="0.6">
        <path d="M314 302 L486 474 M486 302 L314 474" />
      </g>
    </g>`),

  'assiettes-zellige': () => svg('#EFE7D8', '#F9F3E7', '#33586E', `
    <ellipse cx="400" cy="564" rx="190" ry="34" fill="#33586E" opacity="0.12"/>
    <g>
      <ellipse cx="352" cy="512" rx="150" ry="42" fill="#D9CBB2"/>
      <ellipse cx="352" cy="504" rx="150" ry="42" fill="#EFE3CC"/>
      <ellipse cx="352" cy="504" rx="112" ry="30" fill="#F8F0DF"/>
      <g fill="none" stroke="#33586E" stroke-width="3">
        <ellipse cx="352" cy="504" rx="130" ry="36" stroke-dasharray="6 6"/>
        ${Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5;
          const x = 352 + Math.cos(a) * 96;
          const y = 504 + Math.sin(a) * 24;
          return `<path d="M${x} ${y - 8} l6 8 -6 8 -6 -8 Z"/>`;
        }).join('')}
      </g>
    </g>
    <g>
      <ellipse cx="448" cy="452" rx="130" ry="36" fill="#C1902F"/>
      <ellipse cx="448" cy="444" rx="130" ry="36" fill="#E8C777"/>
      <ellipse cx="448" cy="444" rx="98" ry="26" fill="#F5E5B9"/>
      <g fill="none" stroke="#8E3B2C" stroke-width="3">
        <ellipse cx="448" cy="444" rx="112" ry="30" stroke-dasharray="5 7"/>
        ${Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          const x = 448 + Math.cos(a) * 82;
          const y = 444 + Math.sin(a) * 22;
          return `<path d="M${x} ${y - 7} l5 7 -5 7 -5 -7 Z"/>`;
        }).join('')}
      </g>
      <ellipse cx="448" cy="444" rx="46" ry="12" fill="#8E3B2C" opacity="0.85"/>
      <ellipse cx="448" cy="442" rx="30" ry="7" fill="#C1902F"/>
    </g>
    <g>
      <ellipse cx="400" cy="540" rx="112" ry="30" fill="#33586E"/>
      <ellipse cx="400" cy="533" rx="112" ry="30" fill="#4A7488"/>
      <ellipse cx="400" cy="533" rx="84" ry="22" fill="#6E95A4"/>
      <ellipse cx="400" cy="533" rx="52" ry="13" fill="#F0E6D2"/>
      <ellipse cx="400" cy="533" rx="22" ry="6" fill="#C1902F"/>
    </g>`),

  'pouf-cuir': () => svg('#F0E5D5', '#F9F2E6', '#7C4C22', `
    <ellipse cx="400" cy="576" rx="150" ry="26" fill="#7C4C22" opacity="0.16"/>
    <path d="M292 420 Q292 360 400 360 Q508 360 508 420 L508 520 Q508 580 400 580 Q292 580 292 520 Z" fill="#9A6235"/>
    <path d="M292 420 Q292 360 400 360 Q508 360 508 420 Q508 464 400 472 Q292 464 292 420 Z" fill="#B57F4C"/>
    <path d="M292 420 Q400 476 508 420" fill="none" stroke="#5F3917" stroke-width="4" opacity="0.45"/>
    <path d="M320 384 Q400 426 480 384" fill="none" stroke="#F0D9B6" stroke-width="2.5" stroke-dasharray="4 7" opacity="0.9"/>
    <g fill="#E8C36A" opacity="0.95">
      <path d="M400 486 l12 17 21 2 -15 15 4 21 -22 -11 -22 11 4 -21 -15 -15 21 -2 Z"/>
      <circle cx="400" cy="534" r="4"/>
    </g>
    <g stroke="#5F3917" stroke-width="2" opacity="0.4" fill="none">
      <path d="M312 452 q-6 60 8 98 M488 452 q6 60 -8 98"/>
    </g>`),

  'lampe-cuir': () => svg('#EDE5D5', '#F6F0E3', '#8E6430', `
    <line x1="400" y1="212" x2="400" y2="282" stroke="#6B421F" stroke-width="4"/>
    <path d="M348 292 L452 292 L436 270 L364 270 Z" fill="#A76B35"/>
    <path d="M344 292 L456 292 L472 526 L328 526 Z" fill="#C08A4E"/>
    <path d="M344 292 L400 292 L400 526 L328 526 Z" fill="#D5A66C" opacity="0.55"/>
    <g stroke="#6B421F" stroke-width="2.5" opacity="0.6" fill="none">
      <path d="M340 340 L460 340 M334 400 L466 400 M330 460 L470 460"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${352 + i * 16} 300 L${336 + i * 16} 516"/>`).join('')}
    </g>
    <g fill="#F3D48B">
      <path d="M400 356 l12 17 21 2 -15 14 4 21 -22 -11 -22 11 4 -21 -15 -14 21 -2 Z"/>
    </g>
    <path d="M328 526 L472 526 L464 548 L336 548 Z" fill="#8E6430"/>
    <path d="M348 548 L354 570 L446 570 L452 548 Z" fill="#6B421F"/>
    <g fill="#8E6430"><circle cx="356" cy="574" r="6"/><circle cx="400" cy="578" r="6"/><circle cx="444" cy="574" r="6"/></g>`)
};

for (const [name, render] of Object.entries(designs)) {
  writeFileSync(join(outDir, `${name}.svg`), render().trim() + '\n');
  console.log(`created public/images/products/${name}.svg`);
}
