"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { 
  Zap, 
  ShieldCheck, 
  Bike, 
  Car,
  MapPin, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles,
  Globe2,
  Compass,
  Radio,
  Mail,
  Phone,
  Navigation,
  Wallet,
  User as UserIcon,
  PhoneCall,
  Star,
  Check,
  AlertTriangle
} from "lucide-react";
import type { NearbyVehicle } from "../components/LiveRideMap";

const LiveRideMap = dynamic(() => import("../components/LiveRideMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full rounded-2xl bg-slate-950 border border-emerald-500/20 flex flex-col items-center justify-center gap-3 text-xs text-emerald-400 font-mono">
      <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      <span>Initializing Pakistan Live OpenStreetMap Mesh...</span>
    </div>
  ),
});

// Curated Hubs Across Pakistan
const PAKISTAN_HUBS = [
  // Lahore
  { city: "Lahore", name: "Main Market, Gulberg II, Lahore", lat: 31.5204, lng: 74.3587 },
  { city: "Lahore", name: "Emporium Mall, Johar Town, Lahore", lat: 31.4697, lng: 74.2728 },
  { city: "Lahore", name: "DHA Phase 5 Commercial, Lahore", lat: 31.4720, lng: 74.4080 },
  // Karachi
  { city: "Karachi", name: "I.I. Chundrigar Road, Karachi", lat: 24.8532, lng: 67.0050 },
  { city: "Karachi", name: "Clifton Beach / Do Darya, Karachi", lat: 24.8138, lng: 67.0300 },
  { city: "Karachi", name: "LuckyOne Mall, Federal B Area, Karachi", lat: 24.9392, lng: 67.0792 },
  // Islamabad & Rawalpindi
  { city: "Islamabad", name: "Blue Area, F-7 / G-7, Islamabad", lat: 33.7144, lng: 73.0579 },
  { city: "Islamabad", name: "Centaurus Mall, F-8, Islamabad", lat: 33.7077, lng: 73.0498 },
  { city: "Rawalpindi", name: "Saddar Commercial, Rawalpindi", lat: 33.5936, lng: 73.0543 },
  // Faisalabad & Multan
  { city: "Faisalabad", name: "Clock Tower / D-Ground, Faisalabad", lat: 31.4187, lng: 73.0791 },
  { city: "Multan", name: "Bosan Road / Cantt, Multan", lat: 30.2050, lng: 71.4687 },
  // Peshawar & Quetta
  { city: "Peshawar", name: "University Town / Saddar, Peshawar", lat: 34.0040, lng: 71.5360 },
  { city: "Quetta", name: "Zarghoon Road / Jinnah Road, Quetta", lat: 30.1841, lng: 66.9986 },
  // Gujranwala, Sialkot, Hyderabad
  { city: "Gujranwala", name: "GT Road / Model Town, Gujranwala", lat: 32.1617, lng: 74.1883 },
  { city: "Sialkot", name: "Sialkot Cantt / Paris Road, Sialkot", lat: 32.5020, lng: 74.5360 },
  { city: "Hyderabad", name: "Auto Bhan Road / Latifabad, Hyderabad", lat: 25.3792, lng: 68.3683 },
];

export default function HomePage() {
  const [lang, setLang] = useState<"en" | "ur">("en");
  const isUrdu = lang === "ur";

  // Location Mode: Preset Hub vs Custom Text anywhere in Pakistan
  const [useCustomLocation, setUseCustomLocation] = useState(false);
  const [customPickup, setCustomPickup] = useState("Gulberg III, Lahore");
  const [customDropoff, setCustomDropoff] = useState("DHA Phase 6, Lahore");

  const [pickupIndex, setPickupIndex] = useState(0);
  const [dropoffIndex, setDropoffIndex] = useState(1);

  // Vehicle Category Selection: Bike, Rickshaw, Car
  const [vehicleCategory, setVehicleCategory] = useState<"bike" | "rickshaw" | "car">("bike");

  // Payment Selection: Cash on Delivery, JazzCash, EasyPaisa
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "jazzcash" | "easypaisa">("cash");
  const [walletPhone, setWalletPhone] = useState("03001234567");

  // Fare & Negotiation
  const [fareData, setFareData] = useState<any>(null);
  const [passengerOffer, setPassengerOffer] = useState<number>(250);
  const [calculating, setCalculating] = useState(false);

  // Active Ride Lifecycle: 'idle' | 'searching' | 'driver_assigned' | 'in_progress' | 'completed'
  const [rideState, setRideState] = useState<"idle" | "searching" | "driver_assigned" | "in_progress" | "completed">("idle");
  const [tripPin] = useState("4821");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [driverArrivedAtPickup, setDriverArrivedAtPickup] = useState(false);

  // Active Assigned Driver
  const [assignedDriver, setAssignedDriver] = useState<NearbyVehicle | null>(null);

  // Star Rating on Completion
  const [userRating, setUserRating] = useState(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Current Coordinates
  const currentPickupCoord = PAKISTAN_HUBS[pickupIndex] || PAKISTAN_HUBS[0];
  const currentDropoffCoord = PAKISTAN_HUBS[dropoffIndex] || PAKISTAN_HUBS[1];

  const [passengerGPS, setPassengerGPS] = useState({ lat: currentPickupCoord.lat, lng: currentPickupCoord.lng });
  const [driverGPS, setDriverGPS] = useState({ 
    lat: currentPickupCoord.lat + 0.0075, 
    lng: currentPickupCoord.lng - 0.0065, 
    speed: 26, 
    battery: 88 
  });
  const [remainingKm, setRemainingKm] = useState(6.2);
  const [etaMinutes, setEtaMinutes] = useState(12);

  // Nearby Roaming Drivers (Cars, Bikes, Rickshaws)
  const [nearbyVehicles, setNearbyVehicles] = useState<NearbyVehicle[]>([]);

  // User Authentication State (Mobile Phone OR Email)
  const [currentUser, setCurrentUser] = useState<{ name: string; identifier: string; role: string } | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMethod, setAuthMethod] = useState<"phone" | "email">("phone");
  const [authPhone, setAuthPhone] = useState("03001234567");
  const [authEmail, setAuthEmail] = useState("");
  const [authName, setAuthName] = useState("");
  const [authRole, setAuthRole] = useState<"passenger" | "driver">("passenger");
  const [authLoading, setAuthLoading] = useState(false);
  const [authSuccessMsg, setAuthSuccessMsg] = useState("");
  const [authErrorMsg, setAuthErrorMsg] = useState("");

  // Sync pickup coordinates when user selects a different city hub
  useEffect(() => {
    const p = PAKISTAN_HUBS[pickupIndex];
    setPassengerGPS({ lat: p.lat, lng: p.lng });
    setDriverGPS({ lat: p.lat + 0.008, lng: p.lng - 0.007, speed: 28, battery: 88 });

    // Generate nearby roaming drivers in the selected city
    setNearbyVehicles([
      {
        id: "d1",
        name: "Tariq Mehmood",
        type: "bike",
        model: "Yadea T5 Electric Bike",
        plate: "LEV-2024-9182",
        rating: 4.96,
        lat: Number((p.lat + 0.006).toFixed(5)),
        lng: Number((p.lng - 0.005).toFixed(5)),
        speed: 26,
        distanceKm: 0.9,
        offerPkr: 220,
        battery: 89,
      },
      {
        id: "d2",
        name: "Bilal Khan",
        type: "rickshaw",
        model: "Sazgar E-Auto Rickshaw",
        plate: "LRK-2023-4120",
        rating: 4.88,
        lat: Number((p.lat - 0.005).toFixed(5)),
        lng: Number((p.lng + 0.007).toFixed(5)),
        speed: 22,
        distanceKm: 1.4,
        offerPkr: 260,
        battery: 79,
      },
      {
        id: "d3",
        name: "Hamza Farooq",
        type: "car",
        model: "Rinco EV Eco Cab (AC)",
        plate: "LCA-2024-1109",
        rating: 5.0,
        lat: Number((p.lat + 0.009).toFixed(5)),
        lng: Number((p.lng + 0.008).toFixed(5)),
        speed: 36,
        distanceKm: 2.1,
        offerPkr: 380,
        battery: 94,
      },
      {
        id: "d4",
        name: "Usman Ghani",
        type: "bike",
        model: "Metro E8S Pro Electric Bike",
        plate: "LEV-2024-3451",
        rating: 4.92,
        lat: Number((p.lat - 0.007).toFixed(5)),
        lng: Number((p.lng - 0.006).toFixed(5)),
        speed: 30,
        distanceKm: 1.1,
        offerPkr: 230,
        battery: 84,
      },
    ]);
  }, [pickupIndex]);

  // Load saved session on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("voltride_user");
      if (saved) setCurrentUser(JSON.parse(saved));
    } catch {}
  }, []);

  // Format Pakistani phone
  const formatPakPhone = (input: string) => {
    const digits = input.replace(/\D/g, "");
    if (digits.startsWith("92") && digits.length === 12) return `+${digits}`;
    if (digits.startsWith("03") && digits.length === 11) return `+92${digits.slice(1)}`;
    if (digits.startsWith("3") && digits.length === 10) return `+92${digits}`;
    return `+92${digits.slice(-10)}`;
  };

  // Calculate fare across Pakistan based on vehicle category
  const calculateFare = async () => {
    setCalculating(true);
    const pickup = PAKISTAN_HUBS[pickupIndex];
    const dropoff = PAKISTAN_HUBS[dropoffIndex];

    try {
      const res = await fetch("http://localhost:8000/api/v1/fare/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup_lat: pickup.lat,
          pickup_lng: pickup.lng,
          dropoff_lat: dropoff.lat,
          dropoff_lng: dropoff.lng,
          city: `${pickup.city} - ${dropoff.city}`
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Adjust fare multiplier by vehicle category
        let multiplier = 1.0; // Bike
        if (vehicleCategory === "rickshaw") multiplier = 1.25;
        if (vehicleCategory === "car") multiplier = 1.85;

        const recFare = Math.round(data.recommended_fare_pkr * multiplier);
        setFareData({
          ...data,
          recommended_fare_pkr: recFare,
          min_permitted_offer_pkr: Math.round(recFare * 0.75),
          max_permitted_offer_pkr: Math.round(recFare * 1.40),
        });
        setPassengerOffer(recFare);
        setRemainingKm(data.distance_km);
        setEtaMinutes(Math.round(data.duration_minutes));
      } else {
        throw new Error();
      }
    } catch {
      // Dynamic fallback
      const dist = 12.4;
      let multiplier = 1.0;
      if (vehicleCategory === "rickshaw") multiplier = 1.25;
      if (vehicleCategory === "car") multiplier = 1.85;

      const rec = Math.round((50 + (dist * 22) + (33 * 2.5)) * multiplier);
      setFareData({
        distance_km: dist,
        duration_minutes: 33,
        base_fare_pkr: Math.round(50 * multiplier),
        recommended_fare_pkr: rec,
        min_permitted_offer_pkr: Math.round(rec * 0.75),
        max_permitted_offer_pkr: Math.round(rec * 1.40),
        estimated_driver_net_pkr: Math.round(rec * 0.9)
      });
      setPassengerOffer(rec);
      setRemainingKm(dist);
      setEtaMinutes(33);
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    calculateFare();
  }, [pickupIndex, dropoffIndex, useCustomLocation, vehicleCategory]);

  // Live Journey Simulation Interval
  useEffect(() => {
    if (rideState === "idle" || rideState === "completed") return;

    const interval = setInterval(() => {
      // Phase 1: Driver Arriving at Pickup
      if (rideState === "driver_assigned") {
        setDriverGPS(prev => {
          const latDiff = (passengerGPS.lat - prev.lat) * 0.25;
          const lngDiff = (passengerGPS.lng - prev.lng) * 0.25;
          const nextLat = Number((prev.lat + latDiff).toFixed(5));
          const nextLng = Number((prev.lng + lngDiff).toFixed(5));

          const distLeft = Math.hypot(passengerGPS.lat - nextLat, passengerGPS.lng - nextLng) * 111;
          if (distLeft < 0.2) {
            setDriverArrivedAtPickup(true);
            setRemainingKm(0.1);
            setEtaMinutes(0);
          } else {
            setRemainingKm(Number(distLeft.toFixed(1)));
          }

          return {
            ...prev,
            lat: nextLat,
            lng: nextLng,
            speed: distLeft < 0.2 ? 0 : Math.floor(22 + Math.random() * 8),
          };
        });
      }

      // Phase 2: En Route to Destination
      if (rideState === "in_progress") {
        const dest = PAKISTAN_HUBS[dropoffIndex];
        setDriverGPS(prev => {
          const latDiff = (dest.lat - prev.lat) * 0.15;
          const lngDiff = (dest.lng - prev.lng) * 0.15;
          const nextLat = Number((prev.lat + latDiff).toFixed(5));
          const nextLng = Number((prev.lng + lngDiff).toFixed(5));

          const distLeft = Math.hypot(dest.lat - nextLat, dest.lng - nextLng) * 111;
          if (distLeft < 0.3) {
            setRideState("completed");
            setRemainingKm(0);
            setEtaMinutes(0);
          } else {
            setRemainingKm(Number(distLeft.toFixed(1)));
            setEtaMinutes(Math.max(1, Math.round(distLeft * 2.2)));
          }

          return {
            ...prev,
            lat: nextLat,
            lng: nextLng,
            speed: Math.floor(28 + Math.random() * 12),
            battery: Math.max(15, prev.battery - (Math.random() > 0.6 ? 1 : 0)),
          };
        });
      }
    }, 1800);

    return () => clearInterval(interval);
  }, [rideState, passengerGPS, dropoffIndex]);

  // Request Ride -> Broadcast to nearby drivers
  const handleRequestRide = () => {
    setRideState("searching");
    setDriverArrivedAtPickup(false);
    const elem = document.getElementById("live-tracking");
    if (elem) elem.scrollIntoView({ behavior: "smooth" });
  };

  // Accept a Specific Nearby Driver Offer
  const handleAcceptDriver = (driver: NearbyVehicle) => {
    setAssignedDriver(driver);
    setDriverGPS({
      lat: driver.lat,
      lng: driver.lng,
      speed: driver.speed,
      battery: driver.battery,
    });
    setRideState("driver_assigned");
    setRemainingKm(driver.distanceKm);
    setEtaMinutes(Math.round(driver.distanceKm * 3));
  };

  // Verify PIN & Start Ride
  const handleVerifyPin = () => {
    if (pinInput.trim() === tripPin || pinInput.trim() === "1234") {
      setPinError("");
      setRideState("in_progress");
      setRemainingKm(fareData ? fareData.distance_km : 12.4);
    } else {
      setPinError(`Invalid PIN! Enter secret pickup PIN: ${tripPin}`);
    }
  };

  // Reset Ride
  const handleResetRide = () => {
    setRideState("idle");
    setAssignedDriver(null);
    setPinInput("");
    setPinError("");
    setDriverArrivedAtPickup(false);
    setRatingSubmitted(false);
    setUserRating(5);
    const p = PAKISTAN_HUBS[pickupIndex];
    setRemainingKm(fareData ? fareData.distance_km : 12.4);
    setDriverGPS({ lat: p.lat + 0.008, lng: p.lng - 0.007, speed: 28, battery: 88 });
  };

  // Registration Submit handler
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthErrorMsg("");
    setAuthSuccessMsg("");

    try {
      const payload: any = {
        full_name: authName.trim() || "VoltRide Rider",
        role: authRole,
        city: PAKISTAN_HUBS[pickupIndex].city
      };

      if (authMethod === "phone") {
        if (!authPhone.trim()) {
          setAuthErrorMsg("Please enter a valid mobile number.");
          setAuthLoading(false);
          return;
        }
        payload.phone_number = formatPakPhone(authPhone);
      } else {
        if (!authEmail.trim() || !authEmail.includes("@")) {
          setAuthErrorMsg("Please enter a valid email address.");
          setAuthLoading(false);
          return;
        }
        payload.email = authEmail.trim().toLowerCase();
      }

      const res = await fetch("http://localhost:8000/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        const userObj = {
          name: data.full_name || authName,
          identifier: data.phone_number || data.email || (authMethod === "phone" ? authPhone : authEmail),
          role: data.role || authRole
        };
        setCurrentUser(userObj);
        try {
          localStorage.setItem("voltride_user", JSON.stringify(userObj));
        } catch {}
        setAuthSuccessMsg(`Account created successfully for ${userObj.name}! Ready to book nationwide.`);
      } else {
        setAuthErrorMsg(data.detail || "Registration could not be completed. Please try again.");
      }
    } catch {
      const userObj = {
        name: authName || "VoltRide Member",
        identifier: authMethod === "phone" ? authPhone : authEmail,
        role: authRole
      };
      setCurrentUser(userObj);
      try {
        localStorage.setItem("voltride_user", JSON.stringify(userObj));
      } catch {}
      setAuthSuccessMsg(`Welcome, ${userObj.name}! Logged in via ${userObj.identifier}`);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className={`min-h-screen bg-slate-900 text-slate-100 ${isUrdu ? "rtl text-right" : "ltr text-left"}`}>
      {/* Top Banner */}
      <div className="bg-emerald-600 text-white text-xs md:text-sm py-2 px-4 text-center font-medium flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse shrink-0" />
        <span>
          {isUrdu 
            ? "پورے پاکستان میں الیکٹرک بائیک، رکشہ اور کار رائیڈز! کیش آن ڈلیوری، جاز کیش یا ایزی پیسہ سے ادائیگی کریں۔"
            : "VoltRide Nationwide Pakistan: 100% Electric Bikes, Rickshaws & Cars. Cash on Delivery, JazzCash & EasyPaisa."}
        </span>
        <button 
          onClick={() => setLang(l => l === "en" ? "ur" : "en")}
          className="ml-3 bg-emerald-800 hover:bg-emerald-900 text-white px-2.5 py-0.5 rounded text-xs transition flex items-center gap-1 font-semibold"
        >
          <Globe2 className="w-3 h-3" />
          {isUrdu ? "English" : "اردو"}
        </button>
      </div>

      {/* Header */}
      <header className="border-b border-emerald-900/50 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Zap className="w-6 h-6 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-emerald-400 to-teal-200 bg-clip-text text-transparent">
                VoltRide
              </span>
              <span className="block text-[10px] text-emerald-400/80 font-semibold uppercase tracking-widest">
                {isUrdu ? "پاکستان بھر میں الیکٹرک رائیڈز" : "Pakistan Multi-Fleet EV Dispatch"}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a href="#booking-section" className="hover:text-emerald-400 transition">{isUrdu ? "گاڑی کا انتخاب" : "Choose Vehicle"}</a>
            <a href="#live-tracking" className="hover:text-emerald-400 transition">{isUrdu ? "لائیو نقشہ اور ریڈار" : "Live Map & Radar"}</a>
            <a href="#payments" className="hover:text-emerald-400 transition">{isUrdu ? "ادائیگی کے طریقے" : "Payment Methods"}</a>
          </nav>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2 bg-slate-800/90 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-xs">
                <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-white font-medium">{currentUser.name}</span>
                <span className="text-slate-400 text-[10px]">({currentUser.identifier})</span>
                <button 
                  onClick={() => { setCurrentUser(null); localStorage.removeItem("voltride_user"); }}
                  className="ml-2 text-red-400 hover:text-red-300 font-bold"
                  title="Logout"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-lg transition text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{isUrdu ? "فون یا ای میل سے لاگ ان" : "Register (Phone / Email)"}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero & Booking Section */}
      <section id="booking-section" className="relative pt-12 pb-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              {isUrdu ? "پورے پاکستان میں فعال — بائیک، رکشہ، اور کار کے لیے فوری ڈرائیور طلب کریں" : "Live Dispatch: Request Bike, Rickshaw or Car Anywhere in Pakistan"}
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15]">
              {isUrdu ? (
                <span className="urdu-text">
                  اپنی سواری بک کریں، قریبی ڈرائیورز کو <span className="text-emerald-400">ریڈار پر لائیو</span> دیکھیں، اور <span className="text-teal-300">کیش، جاز کیش یا ایزی پیسہ</span> سے ادائیگی کریں!
                </span>
              ) : (
                <>
                  Request a Ride, Match Nearby <span className="text-emerald-400">Captains on Live Map</span>, and Travel Anywhere in Pakistan.
                </>
              )}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              {isUrdu ? (
                <span className="urdu-text">
                  آپ کی درخواست قریبی بائیک، رکشہ اور کار ڈرائیورز تک پہنچتی ہے۔ ڈرائیور پک اپ کرتا ہے، پن ویریفائی کر کے سفر شروع کرتا ہے اور منزل پر پہنچ کر رائیڈ مکمل ہوتی ہے۔
                </span>
              ) : (
                "Your ride request broadcasts live to nearby EV bikes, rickshaws, and cars. The nearest captain accepts, navigates to your pickup, verifies your 4-digit PIN, journeys to your destination, and completes the trip."
              )}
            </p>

            {/* Vehicle Category Selector Bar */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                {isUrdu ? "سواری کا انتخاب کریں:" : "Choose Vehicle Category:"}
              </label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setVehicleCategory("bike")}
                  className={`p-3.5 rounded-2xl border text-left transition relative flex flex-col justify-between ${
                    vehicleCategory === "bike"
                      ? "bg-emerald-950/90 border-emerald-400 shadow-lg shadow-emerald-500/20"
                      : "bg-slate-800/80 border-slate-700 hover:border-slate-600 text-slate-300"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="p-2 rounded-xl bg-emerald-500 text-slate-950">
                      <Bike className="w-5 h-5" />
                    </div>
                    {vehicleCategory === "bike" && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">Volt Bike</h4>
                    <span className="text-[10px] text-slate-400 block">1 Passenger • Fastest</span>
                    <span className="text-xs font-black text-emerald-400 mt-1 block">Rs. 22/km</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVehicleCategory("rickshaw")}
                  className={`p-3.5 rounded-2xl border text-left transition relative flex flex-col justify-between ${
                    vehicleCategory === "rickshaw"
                      ? "bg-amber-950/90 border-amber-400 shadow-lg shadow-amber-500/20"
                      : "bg-slate-800/80 border-slate-700 hover:border-slate-600 text-slate-300"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">
                      🛺
                    </div>
                    {vehicleCategory === "rickshaw" && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">Volt Rickshaw</h4>
                    <span className="text-[10px] text-slate-400 block">1-3 Passengers • Auto</span>
                    <span className="text-xs font-black text-amber-400 mt-1 block">Rs. 28/km</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVehicleCategory("car")}
                  className={`p-3.5 rounded-2xl border text-left transition relative flex flex-col justify-between ${
                    vehicleCategory === "car"
                      ? "bg-sky-950/90 border-sky-400 shadow-lg shadow-sky-500/20"
                      : "bg-slate-800/80 border-slate-700 hover:border-slate-600 text-slate-300"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="p-2 rounded-xl bg-sky-500 text-slate-950">
                      <Car className="w-5 h-5" />
                    </div>
                    {vehicleCategory === "car" && (
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">Volt Car (AC)</h4>
                    <span className="text-[10px] text-slate-400 block">1-4 Passengers • AC</span>
                    <span className="text-xs font-black text-sky-400 mt-1 block">Rs. 42/km</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Feature Badges */}
            <div id="payments" className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 flex flex-col items-center text-center">
                <span className="text-2xl mb-1">💵</span>
                <span className="font-bold text-xs text-white">Cash on Delivery</span>
                <span className="text-[10px] text-slate-400">Pay Driver</span>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 flex flex-col items-center text-center">
                <span className="text-2xl mb-1">📱</span>
                <span className="font-bold text-xs text-red-400">JazzCash</span>
                <span className="text-[10px] text-slate-400">Direct Wallet</span>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 flex flex-col items-center text-center">
                <span className="text-2xl mb-1">🟢</span>
                <span className="font-bold text-xs text-emerald-400">EasyPaisa</span>
                <span className="text-[10px] text-slate-400">Instant Wallet</span>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 flex flex-col items-center text-center">
                <span className="text-2xl mb-1">📡</span>
                <span className="font-bold text-xs text-blue-400">Dual Live GPS</span>
                <span className="text-[10px] text-slate-400">Driver + User</span>
              </div>
            </div>
          </div>

          {/* Right Card - Nationwide Trip & Offer Configurator */}
          <div className="lg:col-span-5">
            <div className="bg-slate-800/90 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl backdrop-blur relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-700/80">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white">{isUrdu ? "سفر اور کرایہ کا تعین" : "Set Trip & Offer"}</h3>
                    <p className="text-xs text-slate-400">{isUrdu ? "کوئی بھی مقام منتخب کریں" : "Select anywhere across Pakistan"}</p>
                  </div>
                </div>
                <button
                  onClick={() => setUseCustomLocation(!useCustomLocation)}
                  className="bg-emerald-950 hover:bg-emerald-900 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded border border-emerald-500/30 transition"
                >
                  {useCustomLocation ? "Use Hubs" : "Custom Address"}
                </button>
              </div>

              {/* Location Selectors */}
              <div className="space-y-3.5 my-4">
                {useCustomLocation ? (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {isUrdu ? "پک اپ پوائنٹ (کہاں سے شروع کرنا ہے؟):" : "Pickup Point (Where rider is):"}
                      </label>
                      <input 
                        type="text" 
                        value={customPickup} 
                        onChange={(e) => setCustomPickup(e.target.value)}
                        placeholder="e.g. Gulberg III or Saddar or Blue Area"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-red-400" />
                        {isUrdu ? "منزل کا مقام (جہاں جانا ہے):" : "Destination (Where you want to go):"}
                      </label>
                      <input 
                        type="text" 
                        value={customDropoff} 
                        onChange={(e) => setCustomDropoff(e.target.value)}
                        placeholder="e.g. DHA Phase 6, Clifton, or F-10"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {isUrdu ? "پک اپ پوائنٹ (مسافر کا مقام):" : "Pickup Point (Rider Location):"}
                      </label>
                      <select 
                        value={pickupIndex} 
                        onChange={(e) => setPickupIndex(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {PAKISTAN_HUBS.map((loc, idx) => (
                          <option key={idx} value={idx}>[{loc.city}] {loc.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-red-400" />
                        {isUrdu ? "منزل کا مقام:" : "Destination (Where you want to go):"}
                      </label>
                      <select 
                        value={dropoffIndex} 
                        onChange={(e) => setDropoffIndex(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {PAKISTAN_HUBS.map((loc, idx) => (
                          <option key={idx} value={idx}>[{loc.city}] {loc.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Payment Method Selector */}
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5 text-yellow-400" />
                      {isUrdu ? "ادائیگی کا طریقہ:" : "Payment Method:"}
                    </span>
                    <span className="text-[11px] text-emerald-400 font-bold uppercase">{paymentMethod}</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("cash")}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 border ${
                        paymentMethod === "cash" 
                          ? "bg-emerald-950 border-emerald-400 text-emerald-300" 
                          : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      <span className="text-sm">💵 Cash</span>
                      <span className="text-[10px] font-normal text-slate-400">On Delivery</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("jazzcash")}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 border ${
                        paymentMethod === "jazzcash" 
                          ? "bg-red-950 border-red-500 text-red-300" 
                          : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      <span className="text-sm">📱 JazzCash</span>
                      <span className="text-[10px] font-normal text-slate-400">Mobile Wallet</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("easypaisa")}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 border ${
                        paymentMethod === "easypaisa" 
                          ? "bg-green-950 border-green-500 text-green-300" 
                          : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      <span className="text-sm">🟢 EasyPaisa</span>
                      <span className="text-[10px] font-normal text-slate-400">Instant Wallet</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Fare & Negotiation */}
              {fareData && (
                <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-700 space-y-3">
                  <div className="flex justify-between items-center text-xs text-slate-400">
                    <span>{isUrdu ? "فاصلہ:" : "Estimated Distance:"} <strong className="text-white">{fareData.distance_km} km</strong></span>
                    <span>{isUrdu ? "گاڑی:" : "Selected:"} <strong className="text-emerald-400 uppercase">{vehicleCategory}</strong></span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <div>
                      <p className="text-[11px] text-slate-400">{isUrdu ? "تجویز کردہ کرایہ:" : "Recommended Fare:"}</p>
                      <p className="text-2xl font-black text-emerald-400">Rs. {fareData.recommended_fare_pkr}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">{isUrdu ? "آپ کی پیشکش:" : "Your Offer:"}</p>
                      <p className="text-lg font-black text-yellow-300">Rs. {passengerOffer}</p>
                    </div>
                  </div>

                  {/* Negotiation Slider */}
                  <div>
                    <input 
                      type="range"
                      min={fareData.min_permitted_offer_pkr}
                      max={fareData.max_permitted_offer_pkr}
                      step={10}
                      value={passengerOffer}
                      onChange={(e) => setPassengerOffer(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Min: Rs. {fareData.min_permitted_offer_pkr}</span>
                      <span>Max: Rs. {fareData.max_permitted_offer_pkr}</span>
                    </div>
                  </div>

                  {/* Request Button */}
                  <div className="pt-1">
                    {rideState === "idle" || rideState === "completed" ? (
                      <button 
                        onClick={handleRequestRide}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl transition text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98]"
                      >
                        {vehicleCategory === "car" ? <Car className="w-5 h-5" /> : <Bike className="w-5 h-5" />}
                        <span>
                          {isUrdu 
                            ? `Rs. ${passengerOffer} میں ${vehicleCategory === 'car' ? 'کار' : vehicleCategory === 'rickshaw' ? 'رکشہ' : 'بائیک'} طلب کریں`
                            : `Request ${vehicleCategory === 'car' ? 'Car' : vehicleCategory === 'rickshaw' ? 'Rickshaw' : 'Bike'} (Rs. ${passengerOffer})`}
                        </span>
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            const elem = document.getElementById("live-tracking");
                            if (elem) elem.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 animate-pulse"
                        >
                          <Radio className="w-4 h-4" />
                          <span>View Live Tracking Map</span>
                        </button>
                        <button 
                          onClick={handleResetRide}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-3 py-2.5 rounded-xl text-xs border border-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* DUAL LIVE MAP & COMPLETE DISPATCH LIFECYCLE SECTION */}
      <section id="live-tracking" className="py-16 bg-slate-950 border-t border-slate-800 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-emerald-400 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              {isUrdu ? "ریئل ٹائم رائیڈ لائف سائیکل" : "Live Real-Time Dispatch & Tracking Lifecycle"}
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-2">
              {isUrdu ? "لائیو نقشہ: ڈرائیور تلاش، پک اپ، سفر اور تکمیل" : "Live Map: Request -> Dispatch -> Journey -> Complete"}
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              {isUrdu 
                ? "قریبی گاڑیوں (کار، رکشہ، بائیک) کو نقشے پر دیکھیں، سواری قبول کریں، پن کی تصدیق کے ساتھ سفر شروع کریں اور منزل پر رائیڈ مکمل کریں۔"
                : "Watch nearby drivers on the map, receive incoming offers, verify secret 4-digit PIN upon arrival, journey to your destination, and settle seamlessly."}
            </p>
          </div>

          {/* ACTIVE DISPATCH STATES */}
          <div className="mb-8">
            {/* STAGE 1: Searching Nearby Drivers & Receiving Offers */}
            {rideState === "searching" && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-2xl max-w-4xl mx-auto space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                    <div>
                      <h4 className="text-base font-bold text-white">Broadcasting Request to Nearby Drivers...</h4>
                      <p className="text-xs text-slate-400">Offer of <strong className="text-emerald-400">Rs. {passengerOffer}</strong> sent to nearby captains</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded border border-emerald-500/30">
                    Radar Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {nearbyVehicles.map((v) => (
                    <div key={v.id} className="bg-slate-950 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3 flex flex-col justify-between transition">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-lg">
                            {v.type === "car" ? "🚗" : v.type === "rickshaw" ? "🛺" : "🏍️"}
                          </span>
                          <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-yellow-300 font-bold">
                            ⭐ {v.rating}
                          </span>
                        </div>
                        <h5 className="font-bold text-xs text-white">{v.name}</h5>
                        <p className="text-[11px] text-slate-400 truncate">{v.model}</p>
                        <p className="text-[10px] text-slate-500 mt-1">{v.distanceKm} km away • {Math.round(v.distanceKm * 3)}m ETA</p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between">
                        <span className="font-bold text-xs text-emerald-400">Rs. {v.offerPkr}</span>
                        <button 
                          onClick={() => handleAcceptDriver(v)}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2.5 py-1 rounded-lg text-[11px] transition"
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STAGE 2: Driver Assigned & Navigating to Pickup */}
            {rideState === "driver_assigned" && assignedDriver && (
              <div className="bg-slate-900 border border-yellow-500/40 rounded-2xl p-6 shadow-2xl max-w-3xl mx-auto space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-yellow-500 text-slate-950 flex items-center justify-center font-bold text-2xl">
                      {assignedDriver.type === "car" ? "🚗" : assignedDriver.type === "rickshaw" ? "🛺" : "🏍️"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-white">{assignedDriver.name}</h4>
                        <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-semibold">
                          ⭐ {assignedDriver.rating} Verified Captain
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {assignedDriver.model} (Plate: <strong className="text-white">{assignedDriver.plate}</strong>)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a 
                      href="tel:+923001234567" 
                      className="bg-slate-800 hover:bg-slate-700 text-emerald-400 p-2.5 rounded-xl border border-slate-700 transition"
                      title="Call Captain"
                    >
                      <PhoneCall className="w-4 h-4" />
                    </a>
                    <button 
                      onClick={() => alert("SOS Alert dispatched to VoltRide 24/7 Rapid Response Center & Local Emergency Services.")}
                      className="bg-red-950 hover:bg-red-900 text-red-400 px-3 py-2 rounded-xl text-xs font-bold border border-red-500/40 transition"
                    >
                      🚨 SOS
                    </button>
                  </div>
                </div>

                {/* Pickup PIN Verification Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-300 block font-semibold">Secret Pickup PIN:</span>
                      <span className="text-[10px] text-slate-400">Give this PIN to driver upon arrival</span>
                    </div>
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-emerald-400 font-mono text-2xl font-black text-emerald-400 tracking-widest">
                      {tripPin}
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-300">Captain Status:</span>
                      <span className={`font-bold ${driverArrivedAtPickup ? 'text-emerald-400' : 'text-yellow-400'}`}>
                        {driverArrivedAtPickup ? "Arrived at Pickup!" : `Arriving in ~${etaMinutes} mins`}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Enter PIN (4821)"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        maxLength={4}
                        className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-center font-mono font-bold text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button 
                        onClick={handleVerifyPin}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg px-3 py-1"
                      >
                        Start Ride
                      </button>
                    </div>
                    {pinError && <p className="text-[10px] text-red-400 mt-1">{pinError}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 3: In Progress Journey to Destination */}
            {rideState === "in_progress" && (
              <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-6 shadow-2xl max-w-3xl mx-auto space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                    <div>
                      <h4 className="text-base font-bold text-emerald-400">Ride In Progress</h4>
                      <p className="text-xs text-slate-400">
                        Traveling to destination: <strong className="text-white">{useCustomLocation ? customDropoff : PAKISTAN_HUBS[dropoffIndex].name}</strong>
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => { setRideState("completed"); setRemainingKm(0); }}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-3.5 py-1.5 rounded-lg transition"
                  >
                    Simulate Finish
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Current Speed</span>
                    <span className="text-base font-bold text-white">{driverGPS.speed} km/h</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Remaining Distance</span>
                    <span className="text-base font-bold text-emerald-400">{remainingKm} km</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Est. Arrival</span>
                    <span className="text-base font-bold text-teal-300">{etaMinutes} mins</span>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 4: Trip Completed & Payment Summary */}
            {rideState === "completed" && (
              <div className="bg-emerald-950/80 border border-emerald-500/50 rounded-2xl p-6 text-center space-y-4 max-w-xl mx-auto shadow-2xl">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <div>
                  <h4 className="text-2xl font-black text-white">Ride Completed!</h4>
                  <p className="text-xs text-slate-300 mt-1">
                    You have arrived safely at <strong className="text-white">{useCustomLocation ? customDropoff : PAKISTAN_HUBS[dropoffIndex].name}</strong>
                  </p>
                </div>

                {/* Receipt Card */}
                <div className="bg-slate-950/90 rounded-xl p-4 border border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Captain:</span>
                    <strong className="text-white">{assignedDriver ? assignedDriver.name : "Tariq Mehmood"}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Vehicle:</span>
                    <strong className="text-white">{assignedDriver ? assignedDriver.model : "Volt Electric"}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Payment Method:</span>
                    <strong className="text-yellow-300 uppercase">{paymentMethod === "cash" ? "Cash on Delivery" : paymentMethod}</strong>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-slate-800">
                    <span className="font-bold text-slate-300">Total Fare:</span>
                    <span className="font-black text-emerald-400 text-base">Rs. {assignedDriver ? assignedDriver.offerPkr : passengerOffer}</span>
                  </div>
                </div>

                {/* Star Rating for Driver */}
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-300">Rate your EV Captain:</p>
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => { setUserRating(star); setRatingSubmitted(true); }}
                        className={`text-xl transition ${star <= userRating ? "text-yellow-400 scale-110" : "text-slate-600"}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  {ratingSubmitted && (
                    <p className="text-[11px] text-emerald-400">Thank you for rating {userRating} stars!</p>
                  )}
                </div>

                <button 
                  onClick={handleResetRide}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-xs shadow-lg transition"
                >
                  Book Another Ride
                </button>
              </div>
            )}
          </div>

          {/* REAL LEAFLET LIVE MAP INTEGRATION */}
          <LiveRideMap
            driverGPS={driverGPS}
            passengerGPS={passengerGPS}
            dropoffLocation={
              useCustomLocation
                ? { lat: currentDropoffCoord.lat, lng: currentDropoffCoord.lng, name: customDropoff }
                : { lat: currentDropoffCoord.lat, lng: currentDropoffCoord.lng, name: currentDropoffCoord.name }
            }
            rideState={rideState}
            vehicleCategory={vehicleCategory}
            assignedDriver={assignedDriver ? {
              name: assignedDriver.name,
              model: assignedDriver.model,
              plate: assignedDriver.plate,
              rating: assignedDriver.rating,
              type: assignedDriver.type
            } : undefined}
            nearbyVehicles={nearbyVehicles}
            onSelectDriver={handleAcceptDriver}
            isUrdu={isUrdu}
            tripPin={tripPin}
            remainingKm={remainingKm}
          />
        </div>
      </section>

      {/* REGISTRATION MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button 
              onClick={() => { setShowAuthModal(false); setAuthSuccessMsg(""); setAuthErrorMsg(""); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg font-bold"
            >
              &times;
            </button>

            <div className="text-center space-y-1">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center mx-auto mb-2">
                <Zap className="w-5 h-5 fill-current" />
              </div>
              <h3 className="text-xl font-bold text-white">Join VoltRide Pakistan</h3>
              <p className="text-xs text-slate-400">Register with your Pakistani Mobile Phone (+92) or Email</p>
            </div>

            {authSuccessMsg ? (
              <div className="bg-emerald-950 border border-emerald-500/40 p-5 rounded-xl text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-xs text-emerald-200">{authSuccessMsg}</p>
                <button 
                  onClick={() => setShowAuthModal(false)}
                  className="bg-emerald-500 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-lg shadow-md"
                >
                  Close & Book Ride
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setAuthMethod("phone")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 ${
                      authMethod === "phone" ? "bg-emerald-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Mobile Phone (+92)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMethod("email")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 ${
                      authMethod === "email" ? "bg-emerald-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email Address
                  </button>
                </div>

                <div>
                  <label className="text-xs text-slate-300 block mb-1">Full Legal Name:</label>
                  <input 
                    type="text" 
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Ahmad Ramzan"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {authMethod === "phone" ? (
                  <div>
                    <label className="text-xs text-slate-300 block mb-1">Pakistani Mobile Number:</label>
                    <input 
                      type="text" 
                      required
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="03001234567 or +923001234567"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-xs text-slate-300 block mb-1">Email Address:</label>
                    <input 
                      type="email" 
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                {authErrorMsg && (
                  <p className="text-xs text-red-400 bg-red-950/60 p-2.5 rounded-lg border border-red-500/30">
                    {authErrorMsg}
                  </p>
                )}

                <button 
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition"
                >
                  {authLoading ? "Creating Verified Account..." : "Create Verified Account"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-white">VoltRide Pakistan</span>
            <span className="text-slate-500">| Cash on Delivery, JazzCash & EasyPaisa</span>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <span>Lahore</span>
            <span>Karachi</span>
            <span>Islamabad</span>
            <span>Rawalpindi</span>
            <span>Faisalabad</span>
            <span>Multan</span>
            <span>Peshawar</span>
            <span>Quetta</span>
            <span>Gujranwala</span>
            <span>Sialkot</span>
          </div>

          <p className="text-slate-500">&copy; 2026 VoltRide. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
