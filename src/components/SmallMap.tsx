import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

interface SmallMapProps {
  lat: number;
  lng: number;
  label: string;
  openInMapsLabel: string;
}

export function SmallMap({ lat, lng, label, openInMapsLabel }: SmallMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'panchayat-map-pin',
      html: `<div style="width:28px;height:28px;border-radius:9999px;background:#1E3A5F;border:4px solid #ffffff;box-shadow:0 0 0 2px #111827;"></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng]);

  const osmUrl = `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=17/${lat.toFixed(6)}/${lng.toFixed(6)}`;

  return (
    <div className="border border-[#D1D5DB] rounded-[6px] overflow-hidden bg-[#F3F4F6]">
      <div
        ref={containerRef}
        className="w-full h-[220px] z-0"
        aria-label={label}
      />
      <div className="flex items-center justify-between px-3 py-2 bg-white border-t border-[#D1D5DB] text-[18px] font-normal">
        <span className="tabular-nums text-[#374151]">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
        <a
          href={osmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[#1E3A5F] font-bold underline min-h-[56px]"
        >
          <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{openInMapsLabel}</span>
        </a>
      </div>
    </div>
  );
}
