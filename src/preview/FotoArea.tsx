import type { ReactNode } from 'react'

// Ilustrasi contoh kondisi area sebelum & sesudah dibersihkan (bukan foto asli).

export type JenisArea = 'lobi' | 'rapat' | 'toilet' | 'musala' | 'halaman'

export interface CapFoto {
  jam: string // '09.10'
  label: 'Sebelum' | 'Sesudah'
  area: string
}

const DINDING: Record<JenisArea, string> = { lobi: '#dfe3ea', rapat: '#e6e1d8', toilet: '#d9e8ec', musala: '#e3ebe1', halaman: '#cfe3f2' }
const LANTAI: Record<JenisArea, string> = { lobi: '#c9cdd6', rapat: '#c7b299', toilet: '#bcd0d6', musala: '#8fae95', halaman: '#a9c08a' }

const PERABOT: Record<JenisArea, ReactNode> = {
  lobi: (
    <>
      <rect x="40" y="40" width="70" height="90" rx="4" fill="#f4f8fc" stroke="#aab4c4" strokeWidth="4" />
      <rect x="150" y="128" width="116" height="44" rx="10" fill="#41557f" />
      <rect x="142" y="156" width="132" height="34" rx="9" fill="#566c9b" />
      <rect x="152" y="188" width="8" height="12" fill="#2c3a58" />
      <rect x="256" y="188" width="8" height="12" fill="#2c3a58" />
      <rect x="62" y="172" width="30" height="30" rx="4" fill="#a8693f" />
      <path d="M77 172c-20-14-22-36-14-44 10 8 14 22 14 44Zm0 0c18-12 24-32 18-46-12 8-18 24-18 46Z" fill="#4d8a5b" />
    </>
  ),
  rapat: (
    <>
      <rect x="86" y="36" width="128" height="70" rx="4" fill="#fff" stroke="#b9b1a2" strokeWidth="4" />
      <path d="M52 176h196l18 30H34Z" fill="#7a5638" />
      <rect x="52" y="206" width="10" height="46" fill="#5d4029" />
      <rect x="238" y="206" width="10" height="46" fill="#5d4029" />
      {[74, 130, 186].map((x) => (
        <rect key={x} x={x} y="136" width="40" height="40" rx="7" fill="#33435f" />
      ))}
    </>
  ),
  toilet: (
    <>
      <path d="M0 90h300M60 0v170M120 0v170M180 0v170M240 0v170M0 40h300M0 140h300" stroke="#c3d8de" strokeWidth="2" />
      <rect x="44" y="44" width="70" height="56" rx="6" fill="#f3fafc" stroke="#9db8c0" strokeWidth="4" />
      <path d="M36 122h86l-10 26H46Z" fill="#fff" />
      <rect x="72" y="148" width="14" height="46" fill="#eef4f6" />
      <rect x="188" y="112" width="58" height="46" rx="7" fill="#fff" />
      <path d="M182 160h70c0 28-14 42-35 42s-35-14-35-42Z" fill="#fff" />
      <rect x="202" y="200" width="30" height="20" fill="#eef4f6" />
    </>
  ),
  musala: (
    <>
      <path d="M110 170V92c0-26 40-44 40-44s40 18 40 44v78Z" fill="#f7faf5" stroke="#9db39a" strokeWidth="4" />
      {[20, 116, 212].map((x) => (
        <g key={x}>
          <path d={`M${x + 12} 206h56l12 96h-80Z`} fill="#2f6b4a" />
          <path d={`M${x + 22} 218h36l6 64H${x + 16}Z`} fill="none" stroke="#d9c27c" strokeWidth="3" />
        </g>
      ))}
    </>
  ),
  halaman: (
    <>
      <rect x="150" y="70" width="150" height="100" fill="#eef1f5" />
      <rect x="150" y="58" width="150" height="16" fill="#8c4a3a" />
      <rect x="176" y="96" width="32" height="30" fill="#9fb9cf" />
      <rect x="232" y="96" width="32" height="30" fill="#9fb9cf" />
      <rect x="58" y="110" width="14" height="76" fill="#7a5638" />
      <circle cx="65" cy="88" r="44" fill="#5b9160" />
      <path d="M150 170h70l50 230H60Z" fill="#cfd3d8" />
    </>
  ),
}

const KOTORAN = (
  <>
    <ellipse cx="96" cy="292" rx="48" ry="13" fill="#6d5a43" opacity="0.45" />
    <ellipse cx="214" cy="262" rx="32" ry="9" fill="#6d5a43" opacity="0.4" />
    <ellipse cx="190" cy="342" rx="58" ry="14" fill="#6d5a43" opacity="0.35" />
    <path d="m128 244 18-8 10 14-16 9Z" fill="#fff" stroke="#c4c8cf" />
    <path d="m238 300 20 4-4 18-20-6Z" fill="#fff" stroke="#c4c8cf" />
    <path d="m44 336 15-9 12 11-13 12Z" fill="#f2e7cf" stroke="#cbbd9c" />
    {[[70, 256, 20], [160, 300, -30], [252, 350, 45], [120, 356, 70], [200, 232, 10], [28, 292, -20]].map(([x, y, r]) => (
      <path key={`${x}${y}`} d="M0 0c8-9 19-9 24 0-7 8-17 8-24 0Z" fill="#a5722c" transform={`translate(${x} ${y}) rotate(${r})`} />
    ))}
    <rect width="300" height="400" fill="#7b6a4d" opacity="0.13" />
  </>
)

const KILAU = (
  <>
    <path d="M34 400 128 214h30L82 400Z" fill="#fff" opacity="0.32" />
    <path d="m196 400 40-186h12l-26 186Z" fill="#fff" opacity="0.22" />
    {[[70, 300, 9], [226, 280, 12], [160, 350, 8]].map(([x, y, s]) => (
      <path key={x} d={`M${x} ${y - s}q2 ${s - 2} ${s} ${s}q-${s - 2} 2-${s} ${s}q-2-${s - 2}-${s}-${s}q${s - 2}-2 ${s}-${s}Z`} fill="#fff" />
    ))}
  </>
)

/** Ilustrasi area 3:4. `cap` meniru cap waktu & lokasi yang nanti digambar gambarCap(). */
export function FotoArea(props: { area: JenisArea; bersih: boolean; cap?: CapFoto; className?: string }) {
  const { area, bersih, cap } = props
  return (
    <div className={`@container relative overflow-hidden bg-kertas ${props.className ?? 'aspect-[3/4] w-full'}`}>
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        role="img"
        aria-label={`Contoh kondisi area ${bersih ? 'sesudah' : 'sebelum'} dibersihkan`}
      >
        <rect width="300" height="400" fill={DINDING[area]} />
        <rect y="170" width="300" height="230" fill={LANTAI[area]} />
        {area !== 'halaman' && area !== 'musala' && (
          <path d="M0 220h300M0 290h300M110 170 40 400M190 170l70 230M150 170v230" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
        )}
        {PERABOT[area]}
        {bersih ? KILAU : KOTORAN}
      </svg>
      {cap && (
        <>
          <span className="absolute top-[3cqw] right-[3cqw] rounded-full bg-[#0a1224]/45 px-[3cqw] py-[1cqw] text-[3cqw] font-semibold text-white">Foto contoh</span>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a1224]/85 via-[#0a1224]/55 to-transparent px-[4cqw] pt-[14cqw] pb-[4cqw] text-white">
            <div className="flex items-center gap-[3cqw]">
              <span className="angka text-[11cqw] leading-none font-bold tracking-[-0.03em]">{cap.jam}</span>
              <span className="border-l-2 border-[#e6c27a] pl-[2.5cqw] text-[4cqw] leading-[1.35] font-semibold">
                Senin, 4 Jan 2027
                <span className="block text-[#e6c27a]">{cap.label}</span>
              </span>
            </div>
            <p className="mt-[2.5cqw] text-[4cqw] font-semibold">Maryudi, {cap.area}</p>
            <p className="angka text-[3.2cqw] text-white/75">21 m dari titik Kantor BPMP</p>
          </div>
        </>
      )}
    </div>
  )
}
