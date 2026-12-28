"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bike, Car, MapPin, Navigation, Maximize2, Layers, Radio, ShieldCheck } from "lucide-react";

export interface NearbyVehicle {
  id: string;
  name: string;
  type: "bike" | "rickshaw" | "car";
  model: string;
  plate: string;
  rating: number;
  lat: number;
  lng: number;
  speed: number;
  distanceKm: number;
  offerPkr: number;
  battery: number;
}

interface LiveRideMapProps {
  driverGPS: { lat: number; lng: number; speed: number; battery: number };
  passengerGPS: { lat: number; lng: number };
  dropoffLocation?: { lat: number; lng: number; name: string };
  rideState: "idle" | "searching" | "driver_assigned" | "in_progress" | "completed";
  vehicleCategory?: "bike" | "rickshaw" | "car";
  assignedDriver?: { name: string; model: string; plate: string; rating: number; type: "bike" | "rickshaw" | "car" };
  nearbyVehicles?: NearbyVehicle[];
  onSelectDriver?: (driver: NearbyVehicle) => void;
  isUrdu?: boolean;
  tripPin?: string;
  remainingKm?: number;
}

export default function LiveRideMap({
  driverGPS,
  passengerGPS,
  dropoffLocation,
  rideState,
  vehicleCategory = "bike",
  assignedDriver,
  nearbyVehicles = [],
  onSelectDriver,
  isUrdu,
  tripPin = "4821",
  remainingKm = 6.2,
}: LiveRideMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const passengerMarkerRef = useRef<any>(null);
  const dropoffMarkerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const radarCircleRef = useRef<any>(null);
  const nearbyMarkersRef = useRef<any[]>([]);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapTheme, setMapTheme] = useState<"dark" | "osm">("dark");
  const tileLayerRef = useRef<any>(null);

  // Helper to generate distinct vehicle icons
  const getVehicleIconHtml = (type: "bike" | "rickshaw" | "car", name: string, speed: number, isAssigned = false) => {
    let bgColor = "#10b981"; // Emerald for bike
    let borderColor = "#022c22";
    let glowColor = "rgba(16, 185, 129, 0.6)";
    let iconSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
      </svg>
    `;

    if (type === "rickshaw") {
      bgColor = "#f59e0b"; // Amber/Gold for Rickshaw
      glowColor = "rgba(245, 158, 11, 0.6)";
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="18" r="3"></circle><path d="M6 15h12l-2-7H8l-2 7Z"></path><path d="M10 8V5h4v3"></path>
        </svg>
      `;
    } else if (type === "car") {
      bgColor = "#0ea5e9"; // Sky Blue for Car
      glowColor = "rgba(14, 165, 233, 0.6)";
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"></path><circle cx="7" cy="17" r="2"></circle><path d="M9 17h6"></path><circle cx="17" cy="17" r="2"></circle>
        </svg>
      `;
    }

    const badgeSize = isAssigned ? "42px" : "34px";

    return `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <div style="position: relative; width: ${badgeSize}; height: ${badgeSize}; display: flex; align-items: center; justify-content: center;">
          ${isAssigned ? `<div style="position: absolute; inset: -4px; border-radius: 9999px; background: ${glowColor}; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>` : ''}
          <div style="width: 100%; height: 100%; border-radius: 10px; background: ${bgColor}; border: 2px solid ${borderColor}; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 12px ${glowColor}; z-index: 10;">
            ${iconSvg}
          </div>
        </div>
        <div style="margin-top: 2px; background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 1px 4px; font-size: 9px; font-weight: 700; color: #ffffff; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,0.5);">
          ${name.split(" ")[0]} • ${speed} km/h
        </div>
      </div>
    `;
  };

  // Initialize Leaflet map
  useEffect(() => {
    let isMounted = true;

    const initLeaflet = () => {
      const L = (window as any).L;
      if (!L || !mapContainerRef.current || mapInstanceRef.current) return;

      try {
        const centerLat = passengerGPS.lat;
        const centerLng = passengerGPS.lng;

        const map = L.map(mapContainerRef.current, {
          center: [centerLat, centerLng],
          zoom: 14,
          zoomControl: false,
          attributionControl: false,
        });

        L.control.zoom({ position: "topright" }).addTo(map);

        const darkTiles = L.tileLayer(
          "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
          { subdomains: "abcd", maxZoom: 19 }
        );
        darkTiles.addTo(map);
        tileLayerRef.current = darkTiles;
        mapInstanceRef.current = map;

        // Custom Passenger Pickup HTML Icon
        const passengerIcon = L.divIcon({
          className: "custom-passenger-icon",
          html: `
            <div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; inset: 0; border-radius: 9999px; background: rgba(20, 184, 166, 0.45); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
              <div style="width: 28px; height: 28px; border-radius: 9999px; background: #0f766e; border: 2.5px solid #5eead4; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 15px rgba(94, 234, 212, 0.7); z-index: 10;">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
              </div>
            </div>
          `,
          iconSize: [38, 38],
          iconAnchor: [19, 19],
        });

        // Add Passenger Pickup Marker
        const passengerMarker = L.marker([passengerGPS.lat, passengerGPS.lng], { icon: passengerIcon }).addTo(map);
        passengerMarker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; color: #0f172a; padding: 2px;">
            <strong style="color: #0f766e; font-size: 13px;">📍 Rider Location</strong><br/>
            <span>Pickup verified at coordinates</span><br/>
            <span>Secret PIN: <strong style="letter-spacing: 2px; color: #047857;">${tripPin}</strong></span>
          </div>
        `);
        passengerMarkerRef.current = passengerMarker;

        // Add Dropoff Marker if available
        if (dropoffLocation) {
          const dropoffIcon = L.divIcon({
            className: "custom-dropoff-icon",
            html: `
              <div style="width: 28px; height: 28px; border-radius: 9999px; background: #dc2626; border: 2px solid #fecaca; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 12px rgba(220, 38, 38, 0.6);">
                <span style="color: #ffffff; font-size: 12px; font-weight: bold;">🏁</span>
              </div>
            `,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          });
          const dropoffMarker = L.marker([dropoffLocation.lat, dropoffLocation.lng], { icon: dropoffIcon }).addTo(map);
          dropoffMarker.bindPopup(`<strong>Destination:</strong> ${dropoffLocation.name}`);
          dropoffMarkerRef.current = dropoffMarker;
        }

        if (isMounted) setMapLoaded(true);
      } catch (err) {
        console.error("Map init error:", err);
      }
    };

    if ((window as any).L) {
      initLeaflet();
    } else {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => {
        if (isMounted) initLeaflet();
      };
      document.body.appendChild(script);
    }

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Nearby Drivers (Cars, Bikes, Rickshaws) roaming on the map
  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    // Clear old nearby markers
    nearbyMarkersRef.current.forEach(m => mapInstanceRef.current.removeLayer(m));
    nearbyMarkersRef.current = [];

    // When ride is idle or searching, render all nearby roaming vehicles
    if (rideState === "idle" || rideState === "searching") {
      nearbyVehicles.forEach(v => {
        const iconHtml = getVehicleIconHtml(v.type, v.name, v.speed, false);
        const icon = L.divIcon({
          className: "nearby-vehicle-icon",
          html: iconHtml,
          iconSize: [36, 46],
          iconAnchor: [18, 23],
        });

        const marker = L.marker([v.lat, v.lng], { icon }).addTo(mapInstanceRef.current);
        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; color: #0f172a; padding: 2px;">
            <strong style="color: #047857; font-size: 13px;">${v.type === 'car' ? '🚗' : v.type === 'rickshaw' ? '🛺' : '⚡'} ${v.name}</strong><br/>
            <span>${v.model} (${v.plate})</span><br/>
            <span>Rating: <strong>⭐ ${v.rating}</strong></span><br/>
            <span>Distance: <strong>${v.distanceKm} km</strong></span><br/>
            <span>Battery: <strong>${v.battery}%</strong></span><br/>
            <span style="display: block; margin-top: 4px; font-size: 11px; font-weight: bold; color: #0f766e;">Offer: Rs. ${v.offerPkr}</span>
          </div>
        `);

        if (onSelectDriver) {
          marker.on("click", () => onSelectDriver(v));
        }

        nearbyMarkersRef.current.push(marker);
      });
    }
  }, [mapLoaded, nearbyVehicles, rideState]);

  // Manage Assigned Active Driver Marker and Route Polyline
  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    const map = mapInstanceRef.current;

    // Remove previous active driver marker
    if (driverMarkerRef.current) {
      map.removeLayer(driverMarkerRef.current);
      driverMarkerRef.current = null;
    }

    // Only show single assigned driver marker when ride is assigned or in progress
    if (rideState === "driver_assigned" || rideState === "in_progress" || rideState === "completed") {
      const activeType = assignedDriver?.type || vehicleCategory;
      const activeName = assignedDriver?.name || "Tariq Mehmood";
      const iconHtml = getVehicleIconHtml(activeType, activeName, driverGPS.speed, true);

      const driverIcon = L.divIcon({
        className: "active-driver-icon",
        html: iconHtml,
        iconSize: [44, 52],
        iconAnchor: [22, 26],
      });

      const driverMarker = L.marker([driverGPS.lat, driverGPS.lng], { icon: driverIcon }).addTo(map);
      driverMarker.bindPopup(`
        <div style="font-family: inherit; font-size: 12px; color: #0f172a; padding: 2px;">
          <strong style="color: #047857; font-size: 13px;">⚡ Captain ${activeName}</strong><br/>
          <span>${assignedDriver?.model || "Yadea T5 Electric"} (${assignedDriver?.plate || "LEV-2024"})</span><br/>
          <span>Speed: <strong>${driverGPS.speed} km/h</strong></span><br/>
          <span>Battery: <strong>${driverGPS.battery}%</strong></span>
        </div>
      `);
      driverMarkerRef.current = driverMarker;
    }

    // Update Route Polyline
    if (routePolylineRef.current) {
      map.removeLayer(routePolylineRef.current);
      routePolylineRef.current = null;
    }

    if (rideState === "driver_assigned") {
      // Line from Driver to Passenger
      const coords = [
        [driverGPS.lat, driverGPS.lng],
        [passengerGPS.lat, passengerGPS.lng],
      ];
      routePolylineRef.current = L.polyline(coords, {
        color: "#f59e0b", // Yellow dispatch line
        weight: 4,
        opacity: 0.9,
        dashArray: "6, 6",
      }).addTo(map);
    } else if (rideState === "in_progress") {
      // Line from current Driver position to Dropoff destination
      if (dropoffLocation) {
        const coords = [
          [driverGPS.lat, driverGPS.lng],
          [dropoffLocation.lat, dropoffLocation.lng],
        ];
        routePolylineRef.current = L.polyline(coords, {
          color: "#10b981", // Green transit line
          weight: 5,
          opacity: 0.95,
        }).addTo(map);
      }
    }
  }, [mapLoaded, rideState, driverGPS.lat, driverGPS.lng, assignedDriver, vehicleCategory]);

  // Manage Radar Scan Circle when searching for nearby drivers
  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    if (radarCircleRef.current) {
      mapInstanceRef.current.removeLayer(radarCircleRef.current);
      radarCircleRef.current = null;
    }

    if (rideState === "searching") {
      const radar = L.circle([passengerGPS.lat, passengerGPS.lng], {
        radius: 1800,
        color: "#10b981",
        weight: 1.5,
        fillColor: "#10b981",
        fillOpacity: 0.12,
        dashArray: "4, 6",
      }).addTo(mapInstanceRef.current);
      radarCircleRef.current = radar;
    }
  }, [mapLoaded, rideState, passengerGPS.lat, passengerGPS.lng]);

  // Toggle Map Theme
  const toggleMapTheme = () => {
    const L = (window as any).L;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);

    if (mapTheme === "dark") {
      const osmTiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 });
      osmTiles.addTo(map);
      tileLayerRef.current = osmTiles;
      setMapTheme("osm");
    } else {
      const darkTiles = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd",
        maxZoom: 19,
      });
      darkTiles.addTo(map);
      tileLayerRef.current = darkTiles;
      setMapTheme("dark");
    }
  };

  // Recenter Map
  const handleRecenter = () => {
    const L = (window as any).L;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    const markersToFit: any[] = [];
    if (passengerMarkerRef.current) markersToFit.push(passengerMarkerRef.current);
    if (driverMarkerRef.current) markersToFit.push(driverMarkerRef.current);
    if (dropoffMarkerRef.current) markersToFit.push(dropoffMarkerRef.current);
    nearbyMarkersRef.current.forEach(m => markersToFit.push(m));

    if (markersToFit.length > 0) {
      const group = L.featureGroup(markersToFit);
      map.fitBounds(group.getBounds().pad(0.2));
    } else {
      map.setView([passengerGPS.lat, passengerGPS.lng], 14);
    }
  };

  return (
    <div className="relative w-full h-[420px] rounded-2xl overflow-hidden border border-emerald-500/30 shadow-2xl bg-slate-950">
      {/* Map DOM Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Loading Overlay */}
      {!mapLoaded && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-3 z-20">
          <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-emerald-400 font-mono tracking-wide">
            Loading Pakistan Live Dispatch Mesh...
          </span>
        </div>
      )}

      {/* Floating Top Control Bar */}
      <div className="absolute top-3 left-3 right-14 z-10 flex items-center justify-between pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 text-xs text-white shadow-lg pointer-events-auto flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-bold text-emerald-400">
            {rideState === "searching"
              ? "Radar Scanning..."
              : rideState === "driver_assigned"
              ? "Captain Dispatched"
              : rideState === "in_progress"
              ? "Ride In Progress"
              : "Live Fleet Radar"}
          </span>
          <span className="text-slate-400 text-[10px]">
            ({nearbyVehicles.length} Nearby: 🏍️ Bikes, 🛺 Rickshaws, 🚗 Cars)
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={toggleMapTheme}
            className="bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-xl border border-slate-700 text-xs font-semibold backdrop-blur-md shadow-lg flex items-center gap-1 transition"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px]">{mapTheme === "dark" ? "OSM Streets" : "Dark Volt"}</span>
          </button>
          <button
            onClick={handleRecenter}
            className="bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white p-2 rounded-xl border border-slate-700 backdrop-blur-md shadow-lg transition"
            title="Recenter Map View"
          >
            <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
          </button>
        </div>
      </div>

      {/* Floating Radar Scanning Bar when Searching */}
      {rideState === "searching" && (
        <div className="absolute top-14 left-3 right-3 z-10 pointer-events-auto bg-emerald-950/90 backdrop-blur-md border border-emerald-500/50 p-2.5 rounded-xl text-center shadow-2xl animate-pulse">
          <span className="text-xs font-bold text-emerald-300 flex items-center justify-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-spin" />
            Broadcasting ride offer to nearby drivers on map (Bikes, Rickshaws & Cars)...
          </span>
        </div>
      )}

      {/* Floating Bottom Telemetry Overlay Card */}
      <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-slate-800 p-3 rounded-xl shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
            {assignedDriver?.type === "car" ? (
              <Car className="w-4 h-4" />
            ) : (
              <Bike className="w-4 h-4" />
            )}
          </div>
          <div>
            <span className="text-white font-bold block">
              {assignedDriver
                ? `${assignedDriver.name} (${assignedDriver.model})`
                : "Select or Request a Ride (Nearby Drivers on Radar)"}
            </span>
            <span className="text-slate-400 text-[10px]">
              {rideState === "in_progress"
                ? `En Route to Destination • Speed: ${driverGPS.speed} km/h • Battery: ${driverGPS.battery}%`
                : rideState === "driver_assigned"
                ? `Arriving for Pickup • Distance: ${remainingKm} km`
                : "Tap any nearby driver pin on the map to inspect vehicle details"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 font-mono">
          <div className="bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Distance:</span>
            <span className="text-emerald-400 font-bold">{remainingKm} km</span>
          </div>
          <div className="bg-emerald-950 px-2.5 py-1 rounded border border-emerald-500/30">
            <span className="text-[10px] text-emerald-300 block">Secret PIN:</span>
            <span className="text-emerald-400 font-bold tracking-widest">{tripPin}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
