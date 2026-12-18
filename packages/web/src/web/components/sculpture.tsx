export function Sculpture() {
  return <svg className="sculpture" viewBox="0 0 1400 850" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ribbon" x1="200" y1="100" x2="1100" y2="780" gradientUnits="userSpaceOnUse"><stop stopColor="#090b10" /><stop offset=".21" stopColor="#172b30" /><stop offset=".3" stopColor="#bdf5ec" /><stop offset=".33" stopColor="#e7ede9" /><stop offset=".36" stopColor="#556b69" /><stop offset=".4" stopColor="#101315" /><stop offset=".64" stopColor="#080a0c" /><stop offset=".75" stopColor="#1b3839" /><stop offset=".81" stopColor="#59b8be" /><stop offset=".83" stopColor="#cdecef" /><stop offset=".86" stopColor="#323c46" /><stop offset="1" stopColor="#060709" /></linearGradient>
      <linearGradient id="edge" x1="300" y1="600" x2="1150" y2="150" gradientUnits="userSpaceOnUse"><stop stopColor="#07090a" /><stop offset=".35" stopColor="#546d6f" /><stop offset=".48" stopColor="#e3f8f1" /><stop offset=".54" stopColor="#62babe" /><stop offset=".6" stopColor="#232c30" /><stop offset=".86" stopColor="#455c55" /><stop offset="1" stopColor="#0e161b" /></linearGradient>
      <linearGradient id="rim"><stop stopColor="#bdf069" stopOpacity="0" /><stop offset=".48" stopColor="#bdf069" stopOpacity=".4" /><stop offset=".72" stopColor="#65dfe9" stopOpacity=".6" /><stop offset="1" stopColor="#090b0d" /></linearGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="13" /></filter>
    </defs>
    <g className="ribbon-top" transform="rotate(-28 950 200)">
      <ellipse cx="1040" cy="205" rx="405" ry="226" stroke="#294044" strokeWidth="20" opacity=".25" filter="url(#soft)" />
      <ellipse cx="1040" cy="205" rx="405" ry="226" stroke="url(#ribbon)" strokeWidth="32" />
      <ellipse cx="1040" cy="205" rx="419" ry="241" stroke="url(#rim)" strokeWidth="1.2" />
      <ellipse cx="1040" cy="205" rx="391" ry="211" stroke="url(#edge)" strokeWidth="2" />
    </g>
    <g transform="rotate(-31 580 660)">
      <ellipse cx="580" cy="660" rx="530" ry="245" stroke="url(#edge)" strokeWidth="19" />
      <ellipse cx="580" cy="660" rx="542" ry="257" stroke="url(#rim)" strokeWidth="1" />
      <ellipse cx="580" cy="660" rx="520" ry="234" stroke="url(#ribbon)" strokeWidth="2" />
    </g>
  </svg>;
}