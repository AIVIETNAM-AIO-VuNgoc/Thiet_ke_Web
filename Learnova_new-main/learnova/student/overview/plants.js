// Minh họa SVG cùng bảng màu vườn lớp học, mỗi giống có ba giai đoạn.
export function plantSVG(type, stage) {
  const pot = '<ellipse cx="100" cy="178" rx="48" ry="8" fill="#d8d0b7" opacity=".5"/><path d="M68 137h64l-8 36q-24 10-48 0Z" fill="#e9c98c"/><rect x="64" y="131" width="72" height="13" rx="6" fill="#d9ae67"/>';
  const face = '<circle cx="91" cy="149" r="2" fill="#535a36"/><circle cx="109" cy="149" r="2" fill="#535a36"/><path d="M96 155q4 5 8 0" fill="none" stroke="#535a36" stroke-width="2" stroke-linecap="round"/>';
  const stem = '<path d="M100 134V76" fill="none" stroke="#4e8752" stroke-width="7" stroke-linecap="round"/>';
  const leaves = '<path d="M98 117Q58 118 61 92q32-3 37 25" fill="#6d9e64"/><path d="M103 103q32-1 35-26-32-5-35 26" fill="#8fb779"/>';
  let crown;
  if (stage === 0) crown = '<ellipse cx="100" cy="126" rx="21" ry="8" fill="#8d6844"/><path d="M85 123q-5-29 15-31 24 7 15 31Z" fill="#b69a69"/><path d="M100 96q-2 13 3 20" stroke="#e8d5a5" stroke-width="3" fill="none"/>';
  else if (stage === 1) crown = '<path d="M100 134v-34" stroke="#62935b" stroke-width="6"/><path d="M100 111Q63 114 63 89q31-6 37 22" fill="#96b579"/><path d="M100 103q0-28 30-26 6 24-30 26" fill="#6e9b65"/>';
  else if (type === "sunflower") crown = stem + leaves + Array.from({ length: 10 }, (_, i) => `<ellipse cx="100" cy="39" rx="12" ry="20" fill="${i % 2 ? "#edc567" : "#f3d782"}" transform="rotate(${i * 36} 100 65)"/>`).join("") + '<circle cx="100" cy="65" r="24" fill="#bb8746"/><circle cx="92" cy="62" r="3" fill="#513e2a"/><circle cx="108" cy="62" r="3" fill="#513e2a"/><path d="M93 72q7 7 14 0" fill="none" stroke="#513e2a" stroke-width="2.5" stroke-linecap="round"/>';
  else if (type === "blossom") crown = stem + '<path d="M100 132V73" stroke="#8d754c" stroke-width="11"/><circle cx="74" cy="74" r="29" fill="#96b977"/><circle cx="124" cy="76" r="30" fill="#85ad6d"/><circle cx="100" cy="53" r="31" fill="#a3c684"/><circle cx="100" cy="89" r="30" fill="#8eb675"/>' + [[75,60],[121,49],[132,86],[91,91]].map(([x,y]) => `<g transform="translate(${x} ${y})"><path d="M0-10C13-17 15-3 7 1c13 10-2 19-7 8-8 11-18-1-8-8-13-6-3-20 8-11" fill="#fcf3cf"/><circle r="4" fill="#e6ba59"/></g>`).join("");
  else if (type === "leaf") crown = stem + leaves + '<path d="M100 88Q74 69 91 43q28 11 9 45" fill="#4c865b"/><path d="M99 127q-39-3-41-27 29-8 41 27" fill="#7ba06b"/><path d="M102 124q40-5 39-30-31 0-39 30" fill="#548d60"/>';
  else crown = stem + leaves + '<path d="M100 91Q70 72 78 50q29 2 22 41" fill="#8faf70"/><path d="M102 85q0-35 28-39 14 28-28 39" fill="#6b9b62"/>';
  return `<svg viewBox="0 0 200 195" aria-hidden="true"><circle cx="100" cy="97" r="76" fill="#fcf9f2" opacity=".7"/>${pot}${crown}${face}</svg>`;
}
