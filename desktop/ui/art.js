'use strict';

const paths = {
  settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h5m4 0h9M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7', next:'m9 6 6 6-6 6', down:'m6 9 6 6 6-6',
  layers:'m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  moon:'M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  folder:'M3 9V5a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v1M3 20 1.8 11a1 1 0 0 1 1-1h18.4a1 1 0 0 1 1 1L21 20Z',
  bookmark:'M6 3h12v18l-6-4-6 4z', close:'m6 6 12 12M6 18 18 6', check:'m5 12 5 5L20 6',
  device:'M4 4h16v12H4zM2 20h20M9 11l2 2 4-5',
  done:'m7 12 3.5 3.5L17 9M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2', timer:'M21 14a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 14l3-4M9 2h6M12 2v3m6 2 2-2',
  code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  terminal:'m4 6 6 6-6 6m9-1h7', play:'M6 4v16l13-8Z', retry:'M4 11a8 8 0 1 1 1 5M4 5v6h6',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 12h.01',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  loader:'M21 12a9 9 0 1 1-9-9m4 1 1 .5m3 3 .6 1',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10v.2'
};
function icon(name, extra = '') {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon ${extra}"><path d="${paths[name]}"/></svg>`;
}
const logo = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <path fill="#6651db" d="M2 6.5Q2 4 4 5l16 9 16-9q2-1 2 1.5V28l-16 8.2a4 4 0 0 1-4 0L2 28Z"/>
  <path fill="#9d89ff" d="M2 6.5Q2 4 4 5l16 9v11L2 15Z"/>
  <path fill="#4933ad" d="M20 25 2 15v13l16 8.2q1 .55 2 .55Z"/>
  <path fill="#806bf4" d="M20 14 36 5q2-1 2 1.5V15L20 25Z"/>
  <path fill="none" stroke="var(--surface)" stroke-width="2" d="m1 15 19 10 19-10"/>
</svg>`;


// Ilustraciones vectoriales propias. Las siluetas y los reflejos se repiten con una semilla fija.
function landscape() {
  let seed = 27;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grove = (x, y, count, dx, dy, size, color) => Array.from({length:count}, (_,i) => {
    const k = (size * (.45 + random() * .76)).toFixed(2);
    return `<use href="#pine" fill="var(--${color})" transform="translate(${x+i*dx} ${y+i*dy}) scale(${k})"/>`;
  }).join('');
  const ripples = Array.from({length:100}, () => {
    const x = 180 + random()*550, y = 266 + random()*90;
    return `<path stroke="var(--${random() < .65 ? 'mist':'shade'})" opacity="${(.12+random()*.5).toFixed(2)}" d="M${x|0} ${y|0}h${4+(random()*62|0)}"/>`;
  }).join('');
  return `<svg class="hero-art" aria-hidden="true" viewBox="0 0 740 350" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1">
        <stop stop-color="var(--sky-top)"/><stop offset=".54" stop-color="var(--sky-mid)"/><stop offset=".78" stop-color="var(--sky-base)"/>
      </linearGradient>
      <linearGradient id="lake" x2="0" y2="1">
        <stop stop-color="var(--sky-mid)"/><stop offset=".5" stop-color="var(--water)"/><stop offset="1" stop-color="var(--ridge-two)"/>
      </linearGradient>
      <linearGradient id="fog">
        <stop stop-color="var(--cover)"/><stop offset=".17" stop-color="var(--cover)" stop-opacity=".97"/>
        <stop offset=".36" stop-color="var(--cover)" stop-opacity=".55"/><stop offset=".64" stop-color="var(--cover)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="sunset" x2="0" y2="1"><stop stop-color="var(--sun)"/><stop offset="1" stop-color="#ffb39c"/></linearGradient>
      <path id="pine" d="M0 0h-1l-.4-6-8-.7 5.3-4.3-3 .5 4.6-5.1-3.6.4 4.8-6.5-2.5.8 3.2-5-1.7.1L0-34l2.4 8.2-1.3-.3 3.6 5.3-2.7-.6 4.7 6.2-3.6-.4 5.1 5.4-3.6-.5 5.6 4.8-9 .1V0Z"/>
      <path id="crane" d="M0 0q7-1 13 3 6-7 15-7-9 3-14 11Q9 2 0 0"/>
    </defs>
    <rect width="740" height="350" fill="url(#dusk)"/>
    <circle cx="555" cy="110" r="63" fill="url(#sunset)"/>
    <g fill="var(--mist)" opacity=".58">
      <path d="M172 82h100q14-11 33-6 7-12 29-8 12 2 16 6 28-3 35 4l51 4ZM278 89h99l-23 2h-51z"/>
      <path d="M538 100h58q6-6 25-5 12-16 32-10 9-11 29-11 22 0 34 12l24-3v18Z"/>
      <path d="M570 108h149l-54 3h-72zM492 128h140l-33 3h-96zM238 146h102l40 3H208z"/>
      <path d="M372 38h92l23 2H340zM6 120h223l27 2H0z"/>
    </g>
    <path fill="var(--peak)" d="M32 242q85-10 154-34l57-19 74-29 41-21 37-27 23-19 12-1 7 2 12-1 33 28 39 30 81 40 106 42 32 16v19H32Z"/>
    <path fill="var(--shade)" d="M431 94l17-1 38 31 42 30 80 39 106 41v19H458l-63-24 39-14-9-13 24-14-9-25 8-5-16-33Z"/>
    <path fill="var(--ridge-two)" opacity=".6" d="m424 110-26 46-66 56 50-49zm6 23-10 24-47 57 31-47zm-37-3-37 27-82 37 54-29zm68 9 39 39 60 34-59-45z"/>
    <path fill="var(--snow)" d="m325 156 31-17 40-29 22-17 11-1 7 2 12-1 38 31 36 26 32 17-37-11 7 7-36-21 7 12-27-19 1 7-23-19 4 11-12-4-8 23-1-22-16 19 6-16-17 14-5 14-13 5 14-24-18 11 7-11-28 17 5-10-17 7 5-7Z"/>
    <path fill="var(--ice)" d="m430 94 7 2 11-3 38 31 36 26 32 17-37-11 7 7-36-21 7 12-27-19 1 7-23-19 4 11-12-4-8 23 3-34-13 8 9-17-7-6Z"/>
    <path fill="var(--ice)" d="m377 130 26-21-6 9-31 21zm22 0 13-17-7 15-11 9zm55-10 22 17-18-11z"/>
    <g fill="var(--mist)" opacity=".6"><path d="M53 168h236l73 4H33ZM178 179h113l30 2H140ZM498 174h139l25 3H475ZM477 187h110l-18 2h-60Z"/></g>
    <path fill="var(--ridge-one)" d="M0 202q90-35 166-10l67 9 24-3q42 4 74 23l28 4q66 1 111-18l50-9 44 9 28-13 59-17 89-5v104H0Z"/>
    <path fill="var(--ridge-two)" d="M0 183l126-11 66 22 56 21 36 7 37 14 79 16-146 15H0Zm361 69 71-9 48-9 36-14 44-13 60-10 44-33 17-3 32-23 27-8v133Z"/>
    <path fill="var(--ridge-three)" d="M456 259q64-9 93-24l53-22 50-11 50-22 38-5v88H430ZM0 219q86-25 192 5l97 20 56 17H0Z"/>
    ${grove(497,258,43,6,-1.78,.52,'ridge-three')}
    ${grove(122,214,43,5,1.16,.45,'ridge-three')}
    <rect y="263" width="740" height="87" fill="url(#lake)"/>
    <path fill="var(--mist)" opacity=".7" d="M220 264h478l-43 2H220zm147 7h160l-22 2H350zm-84 13h128l-74 3h-74z"/>
    ${ripples}
    <path fill="var(--ridge-three)" d="M740 171q-46 42-104 72l-80 27h184Z"/>
    ${grove(598,251,24,7,-3,1,'ridge-three')}
    <path fill="var(--near)" d="M740 198q-47 36-59 38l-33 27-38 9-58 6-8 5h-58l-9 5h263Z"/>
    ${grove(618,276,24,6,-2.3,1.38,'near')}
    ${grove(651,268,10,10,-3.1,2.25,'near')}
    <g fill="var(--near)" transform="translate(538 222)">
      <path d="M-39-3Q0 5 39-3L33 3 21 5H-21L-33 3Z"/>
      <path d="M-32 5h64v4h-64zM-22 8h5l-4 53h-6zM22 8h-5l4 53h6zM-31 18h62v4h-62zM-3 8h6v12h-6Z"/>
    </g>
    <path fill="var(--near)" opacity=".38" d="M511 289h7l-2 6h-3l2 9h-5zm47 0h6v5h-7v4h5l-2 11-3-8zm-59 5h38v1h-38zm45 15h28v2h-28z"/>
    <g fill="var(--near)">
      <use href="#crane" transform="translate(314 49) rotate(-8) scale(.9)"/>
      <use href="#crane" transform="translate(281 61) rotate(9) scale(.6)"/>
      <use href="#crane" transform="translate(348 63) rotate(6) scale(.56)"/>
    </g>
    <path fill="var(--near)" d="M740 246q-30 27-43 44l-46 13-24 17-49 10-8 6-68 14h238Z"/>
    ${grove(596,337,22,7,-2.4,1.18,'near')}
    ${grove(678,327,9,10,-3,2.53,'near')}
    <rect width="740" height="350" fill="url(#fog)"/>
  </svg>`;
}
function jacket(done) {
  const waves = Array.from({length:8}, (_,i) => Array.from({length:5}, (_,j) =>
    `<g transform="translate(${j*28-(i%2)*14} ${64+i*9})">${[14,11,8,5,2].map(r => `<path d="M-${r} 0a${r} ${r} 0 0 1 ${r*2} 0" stroke="#a9e6d5" stroke-width=".85" fill="#156962"/>`).join('')}</g>`).join('')).join('');
  const rays = Array.from({length:31}, (_,i) => `<path transform="rotate(${i*4.5-72} 48 98)" d="M48 98V31" stroke="#ffdfac" stroke-width="1.15"/>`).join('');
  return `<svg class="jacket" viewBox="0 0 90 119" aria-hidden="true">
    <rect width="90" height="119" fill="${done?'#175952':'#ba4c30'}"/>
    ${done ? `<circle cx="55" cy="39" r="22" fill="#ffdfac"/>${waves}` :
      `<circle cx="43" cy="54" r="30" fill="#ee8542"/>${rays}<path d="M40 119 48 98 54 119" fill="#863025"/>`}
    <path fill="#101534" opacity=".22" d="M0 0h7v119H0z"/><path stroke="#ffffff" opacity=".3" d="M8 0v119"/>
    <path fill="#fff" opacity=".09" d="M0 0h90v2H0z"/><path fill="#141333" opacity=".22" d="M0 116h90v3H0z"/>
  </svg>`;
}
function paradigmArt(id) {
  return `<span class="art"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" aria-hidden="true">${[
    '<path d="M9 7h3c3 0 5 3 7 7l7 16q1.8 4 6 2M19 15 9 32" stroke-width="3.7"/>',
    '<path d="M20 12v7M8 26v-7h24v7"/><circle cx="20" cy="8" r="4"/><circle cx="8" cy="30" r="4"/><circle cx="32" cy="30" r="4"/>',
    '<path d="M20 4 34 12v16l-14 8-14-8V12zM6 12l14 8 14-8M20 20v16M13 8l14 8"/>',
    '<path d="M6 13h27l-6-6m7 20H7l6 6"/><circle cx="20" cy="20" r="3.5"/>'
  ][id-1]}</svg></span>`;
}
