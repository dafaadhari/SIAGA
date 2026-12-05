/**
 * Gambar kecil posisi absen terhadap area kantor: lingkaran = radius kantor,
 * titik tengah = titik kantor, titik berwarna = posisi satpam (arah dibuat tetap, jaraknya proporsional).
 * Tidak butuh peta online, jadi tetap tampil di sinyal lemah.
 */
export function DiagramRadius({
  jarak,
  radius,
  ukuran = 72,
}: {
  jarak: number
  radius: number
  ukuran?: number
}) {
  const r = 26 // radius area dalam viewBox 0..64
  const dalam = jarak <= radius
  const skala = Math.min(jarak / radius, 1.12) // posisi di luar area ditahan di tepi gambar
  const x = 32 + skala * r * 0.6
  const y = 32 - skala * r * 0.8
  const warna = dalam ? 'var(--color-aman)' : 'var(--color-bahaya)'
  return (
    <svg viewBox="0 0 64 64" width={ukuran} height={ukuran} role="img" aria-label={`${Math.round(jarak)} meter dari titik kantor, batas ${radius} meter`}>
      <circle cx="32" cy="32" r={r} fill={dalam ? 'var(--color-aman-muda)' : 'var(--color-netral-muda)'} stroke="var(--color-garis)" />
      <circle cx="32" cy="32" r={r} fill="none" stroke={warna} strokeOpacity="0.45" strokeDasharray="3 3" />
      <path d="M32 28v8M28 32h8" stroke="var(--color-dinas)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx={x} cy={y} r="5" fill="#fff" />
      <circle cx={x} cy={y} r="3.6" fill={warna} />
    </svg>
  )
}
