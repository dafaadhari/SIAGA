import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

// Penanda sendiri (divIcon), jadi tidak bergantung pada gambar marker bawaan Leaflet yang sering hilang di Vite
const ikonKantor = L.divIcon({
  className: '',
  html: '<span style="display:grid;place-items:center;width:30px;height:30px;border-radius:9999px;background:#16233f;border:3px solid #fff;box-shadow:0 4px 12px rgb(22 35 63/.35)"><span style="width:8px;height:8px;border-radius:9999px;background:#b8862b"></span></span>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})

/** Pindahkan peta ke titik baru bila titiknya diganti dari luar (GPS, tempel koordinat) */
function IkutiPusat({ lat, lng, kunci }: { lat: number; lng: number; kunci: number }) {
  const map = useMap()
  useEffect(() => {
    if (kunci > 0) map.flyTo([lat, lng], Math.max(map.getZoom(), 17), { duration: 0.6 })
    // hanya saat kunci berubah, bukan tiap geser penanda
  }, [kunci])
  return null
}

function KlikPeta({ onPilih }: { onPilih: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPilih(e.latlng.lat, e.latlng.lng) })
  return null
}

/**
 * F-16: peta titik kantor. Geser penanda atau klik peta untuk memindah titik;
 * lingkaran = radius absen.
 */
export function PetaLokasi(props: {
  lat: number
  lng: number
  radius: number
  /** Naikkan angka ini untuk memindahkan tampilan peta ke titik sekarang */
  kunciPusat: number
  onUbah: (lat: number, lng: number) => void
}) {
  const handler = useMemo(
    () => ({
      dragend: (e: L.LeafletEvent) => {
        const p = (e.target as L.Marker).getLatLng()
        props.onUbah(p.lat, p.lng)
      },
    }),
    [props.onUbah],
  )

  return (
    // isolate: panel Leaflet (z-index 400+) tidak menutupi header admin yang menempel
    <div className="isolate h-full overflow-hidden rounded-2xl ring-1 ring-garis">
      <MapContainer center={[props.lat, props.lng]} zoom={17} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Circle
          center={[props.lat, props.lng]}
          radius={props.radius}
          pathOptions={{ color: '#16233f', weight: 2, fillColor: '#16233f', fillOpacity: 0.1 }}
        />
        <Marker position={[props.lat, props.lng]} draggable icon={ikonKantor} eventHandlers={handler} />
        <KlikPeta onPilih={props.onUbah} />
        <IkutiPusat lat={props.lat} lng={props.lng} kunci={props.kunciPusat} />
      </MapContainer>
    </div>
  )
}
