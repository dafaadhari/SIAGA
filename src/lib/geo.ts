export interface Posisi {
  lat: number
  lng: number
  akurasi: number // meter (radius perkiraan)
}

/**
 * Ambil posisi GPS seakurat mungkin.
 * Catatan: browser TIDAK bisa mendeteksi aplikasi fake GPS. Validasi radius
 * yang sah ada di server (RPC absen); fungsi ini hanya untuk mengambil data
 * dan memberi pratinjau jarak ke satpam.
 */
export function ambilPosisi(timeoutMs = 20000): Promise<Posisi> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Browser ini tidak mendukung GPS'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          akurasi: pos.coords.accuracy,
        }),
      (err) => reject(new Error(pesanErrorGeo(err))),
      { enableHighAccuracy: true, maximumAge: 0, timeout: timeoutMs },
    )
  })
}

/**
 * Pantau posisi sampai akurasinya cukup (GPS sering mulai kasar lalu makin tepat).
 * Panggil fungsi yang dikembalikan untuk berhenti.
 */
export function pantauPosisi(onUpdate: (p: Posisi) => void, onError: (e: Error) => void): () => void {
  if (!('geolocation' in navigator)) {
    onError(new Error('Browser ini tidak mendukung GPS'))
    return () => {}
  }
  const id = navigator.geolocation.watchPosition(
    (pos) => onUpdate({ lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: pos.coords.accuracy }),
    (err) => onError(new Error(pesanErrorGeo(err))),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
  )
  return () => navigator.geolocation.clearWatch(id)
}

function pesanErrorGeo(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser.'
    case err.POSITION_UNAVAILABLE:
      return 'Lokasi tidak terbaca. Pastikan GPS HP menyala.'
    case err.TIMEOUT:
      return 'GPS terlalu lama merespons. Coba lagi di area terbuka.'
    default:
      return 'Gagal membaca lokasi.'
  }
}

/** Jarak dua titik dalam meter (haversine) — sama dengan public.jarak_meter di database */
export function jarakMeter(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(a))
}

export const linkGoogleMaps = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`
