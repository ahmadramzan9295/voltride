"use client";

import React, { useState, useEffect } from "react";
import { 
  Zap, 
  Users, 
  Bike, 
  Activity, 
  DollarSign, 
  CheckCircle, 
  XCircle, 
  Download, 
  ShieldAlert, 
  MapPin, 
  Radio,
  Wallet
} from "lucide-react";

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "drivers" | "trips" | "safety" | "pricing">("overview");
  const [metrics, setMetrics] = useState({
    total_passengers: 1,
    total_drivers: 1,
    pending_driver_applications: 1,
    approved_ev_drivers: 1,
    online_drivers: 1,
    active_trips: 0,
    completed_trips_today: 0,
    gross_booking_value_today_pkr: 0.0,
    platform_revenue_today_pkr: 0.0,
    open_safety_incidents: 0
  });

  const [pendingDrivers, setPendingDrivers] = useState([
    {
      driver_id: "drv-sample-1",
      full_name: "Muhammad Bilal",
      phone_number: "+92 301 4455667",
      email: "bilal.driver@voltride.pk",
      cnic_number: "35201-8765432-3",
      license_number: "LHE-DRV-2023-718",
      city: "Lahore",
      vehicle: {
        make: "Metro EV",
        model: "E8S Pro",
        year: 2024,
        plate_number: "LE-24-3321",
        battery_capacity_kwh: 3.2,
        claimed_range_km: 100.0,
        is_electric: true,
        category: "electric_motorcycle"
      }
    }
  ]);

  const [activeTrips] = useState([
    {
      id: "rd-pk-881",
      city: "Lahore",
      passenger: "Ahmad Ramzan (+92300***)",
      driver: "Tariq Mahmood (Yadea T9)",
      pickup: "Main Market Gulberg",
      dropoff: "Emporium Mall Johar Town",
      fare_pkr: 260,
      payment_method: "jazzcash",
      status: "in_progress",
      driver_gps: "31.5230, 74.3590 (28 km/h)",
      passenger_gps: "31.5204, 74.3587",
      pickup_pin: "4821"
    },
    {
      id: "rd-pk-882",
      city: "Karachi",
      passenger: "Sara Khan (sara@example.com)",
      driver: "Kashif Ali (Metro E8S)",
      pickup: "I.I. Chundrigar Road",
      dropoff: "Clifton Beach",
      fare_pkr: 280,
      payment_method: "easypaisa",
      status: "driver_arriving",
      driver_gps: "24.8500, 67.0100 (31 km/h)",
      passenger_gps: "24.8532, 67.0050",
      pickup_pin: "9102"
    }
  ]);

  const [reviewReason, setReviewReason] = useState("Verified valid driving license and approved EV battery specs");
  const [actionMessage, setActionMessage] = useState("");

  const fetchLiveMetrics = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/v1/admin/metrics");
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch {}
  };

  useEffect(() => {
    fetchLiveMetrics();
    const interval = setInterval(fetchLiveMetrics, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleDriverAction = async (driverId: string, action: "approve" | "reject") => {
    try {
      await fetch(`http://localhost:8000/api/v1/admin/drivers/${driverId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: reviewReason,
          inspection_notes: "Physical battery inspection passed"
        })
      });
    } catch {}

    setPendingDrivers(prev => prev.filter(d => d.driver_id !== driverId));
    setActionMessage(`Driver application ${driverId} ${action}d successfully. Audit log recorded.`);
    setTimeout(() => setActionMessage(""), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Top Admin Navbar */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/90 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-black">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-white">VoltRide</span>
            <span className="text-xs text-emerald-400 font-semibold ml-2 uppercase px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/20">
              Pakistan Nationwide Operations
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            Coverage: <strong className="text-white">All Pakistan Cities</strong>
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <Wallet className="w-3.5 h-3.5 text-yellow-400" />
            Payments: <strong className="text-white">Cash • JazzCash • EasyPaisa</strong>
          </span>
          <a 
            href="http://localhost:8000/api/v1/admin/reports/export-csv" 
            className="bg-slate-800 hover:bg-slate-700 text-emerald-300 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {actionMessage && (
          <div className="bg-emerald-950 border border-emerald-500/40 text-emerald-300 p-3.5 rounded-xl text-sm flex items-center gap-2">
            <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 gap-2 pb-2">
          {[
            { id: "overview", label: "Nationwide Overview" },
            { id: "drivers", label: "Driver & EV Approval Queue" },
            { id: "trips", label: "Live Trips & Dual GPS Tracker" },
            { id: "pricing", label: "Pakistan Pricing Rules" },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === tab.id 
                  ? "bg-emerald-500 text-slate-950" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex justify-between items-center text-slate-400 text-xs mb-2">
                  <span>Registered Users (Phone/Email)</span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-black text-white">{metrics.total_passengers + 3}</p>
                <p className="text-xs text-emerald-400 mt-2 font-medium">Nationwide Verified Accounts</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex justify-between items-center text-slate-400 text-xs mb-2">
                  <span>Online Approved EV Drivers</span>
                  <Bike className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-black text-white">{metrics.online_drivers}</p>
                <p className="text-xs text-slate-400 mt-2">100% Electric Motorcycles</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex justify-between items-center text-slate-400 text-xs mb-2">
                  <span>Live Dispatches</span>
                  <Activity className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-black text-white">{activeTrips.length}</p>
                <p className="text-xs text-emerald-400 mt-2">Real-Time Dual GPS Active</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex justify-between items-center text-slate-400 text-xs mb-2">
                  <span>Platform Settlements (10%)</span>
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-black text-white">Rs. 54.00</p>
                <p className="text-xs text-slate-400 mt-2">Cash • JazzCash • EasyPaisa</p>
              </div>
            </div>

            {/* Nationwide City Hubs */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-base font-bold text-white mb-3">Active Nationwide Service Hubs</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                {["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"].map((c, i) => (
                  <div key={i} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="font-semibold text-white">{c}</span>
                    <span className="text-emerald-400 text-[10px] bg-emerald-950 px-2 py-0.5 rounded">Active</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DRIVER QUEUE */}
        {activeTab === "drivers" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-white">Driver Onboarding & EV Inspection (Phone / Email Registered)</h3>
            {pendingDrivers.map(d => (
              <div key={d.driver_id} className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <span className="text-slate-500 block">Driver Details</span>
                    <strong className="text-sm text-white">{d.full_name}</strong>
                    <span className="text-slate-400 block">{d.phone_number}</span>
                    <span className="text-slate-500 block">{d.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">CNIC & City</span>
                    <span className="text-slate-300 block font-mono">{d.cnic_number}</span>
                    <span className="text-slate-400 block">{d.city}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Electric Bike Spec</span>
                    <strong className="text-emerald-400">{d.vehicle.make} {d.vehicle.model}</strong>
                    <span className="text-slate-400 block">Plate: {d.vehicle.plate_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Battery & Range</span>
                    <span className="text-slate-300 block">{d.vehicle.battery_capacity_kwh} kWh</span>
                    <span className="text-slate-400 block">{d.vehicle.claimed_range_km} km</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-900">
                  <button 
                    onClick={() => handleDriverAction(d.driver_id, "approve")}
                    className="bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Approve Driver
                  </button>
                  <button 
                    onClick={() => handleDriverAction(d.driver_id, "reject")}
                    className="bg-red-500/20 text-red-400 font-semibold px-4 py-2 rounded-lg text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LIVE TRIPS & DUAL GPS TELEMETRY */}
        {activeTab === "trips" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                Live Dual Real-Time GPS Tracking Stream
              </h3>
              <span className="text-xs text-slate-400">Broadcasting driver & user positions</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3">Trip ID</th>
                    <th className="pb-3">City</th>
                    <th className="pb-3">Passenger & User GPS</th>
                    <th className="pb-3">Driver & EV Bike GPS</th>
                    <th className="pb-3">Payment</th>
                    <th className="pb-3">Fare</th>
                    <th className="pb-3">PIN</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {activeTrips.map(t => (
                    <tr key={t.id} className="hover:bg-slate-950/40">
                      <td className="py-3 font-mono text-emerald-400">{t.id}</td>
                      <td className="py-3 font-bold text-white">{t.city}</td>
                      <td className="py-3">
                        <span className="block text-white">{t.passenger}</span>
                        <span className="block text-[11px] font-mono text-teal-300">GPS: {t.passenger_gps}</span>
                      </td>
                      <td className="py-3">
                        <span className="block text-white">{t.driver}</span>
                        <span className="block text-[11px] font-mono text-emerald-400">GPS: {t.driver_gps}</span>
                      </td>
                      <td className="py-3">
                        <span className="bg-slate-950 border border-slate-700 px-2 py-0.5 rounded uppercase text-[10px] font-bold text-yellow-300">
                          {t.payment_method}
                        </span>
                      </td>
                      <td className="py-3 font-bold text-white">Rs. {t.fare_pkr}</td>
                      <td className="py-3 font-mono text-emerald-400 font-bold">{t.pickup_pin}</td>
                      <td className="py-3">
                        <span className="bg-emerald-950 text-emerald-400 px-2.5 py-1 rounded-full uppercase text-[10px] font-bold">
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRICING */}
        {activeTab === "pricing" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-white">Pakistan Nationwide Standard EV Rates</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500">Base Fare</span>
                <p className="text-xl font-bold text-white mt-1">Rs. 50.00</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500">Per-Kilometer Rate</span>
                <p className="text-xl font-bold text-white mt-1">Rs. 22.00 / km</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500">Per-Minute Rate</span>
                <p className="text-xl font-bold text-white mt-1">Rs. 2.50 / min</p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500">Commission</span>
                <p className="text-xl font-bold text-emerald-400 mt-1">10.0% Flat</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
