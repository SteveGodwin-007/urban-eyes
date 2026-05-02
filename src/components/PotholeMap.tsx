import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { Pothole, PotholeStatus } from '../types';
import L from 'leaflet';

// Fix for default Leaflet icon
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const CHENNAI_CENTER: [number, number] = [13.0827, 80.2707];

const STATUS_COLORS = {
  [PotholeStatus.DETECTED]: '#ef4444',
  [PotholeStatus.SENT_TO_GCC]: '#f59e0b',
  [PotholeStatus.VIEWED]: '#3b82f6',
  [PotholeStatus.ACTION_TAKEN]: '#10b981'
};

export default function PotholeMap({ potholes }: { potholes: Pothole[] }) {
  return (
    <div className="h-full min-h-[400px] rounded-3xl overflow-hidden shadow-xl border border-slate-200">
      <MapContainer center={CHENNAI_CENTER} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {potholes.map((pothole) => (
          <React.Fragment key={pothole.id}>
            <Circle 
              center={[pothole.location.latitude, pothole.location.longitude]}
              pathOptions={{ 
                color: STATUS_COLORS[pothole.status] || '#ccc',
                fillColor: STATUS_COLORS[pothole.status] || '#ccc',
                fillOpacity: 0.6
              }}
              radius={300}
            />
            <Marker position={[pothole.location.latitude, pothole.location.longitude]}>
              <Popup className="custom-popup">
                <div className="p-1 space-y-2 min-w-[200px]">
                  <img 
                    src={pothole.imageUrl} 
                    alt="Pothole" 
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Route {pothole.busRouteId}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        pothole.severity === 'LARGE' ? 'bg-red-100 text-red-600' :
                        pothole.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-600' :
                        'bg-blue-100 text-blue-600'
                      }`}>
                        {pothole.severity}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{pothole.status.replace(/_/g, ' ')}</p>
                    <p className="text-[10px] text-slate-500">{new Date(pothole.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              </Popup>
            </Marker>
          </React.Fragment>
        ))}
      </MapContainer>
    </div>
  );
}
