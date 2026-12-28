import { create } from 'zustand';

export interface LocationPoint {
  address: string;
  lat: number;
  lng: number;
}

export interface DriverOffer {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverTrips: number;
  vehicleMake: string;
  vehicleModel: string;
  vehiclePlate: string;
  offeredFarePkr: number;
  etaMinutes: number;
}

interface PassengerRideState {
  pickup: LocationPoint;
  destination: LocationPoint;
  recommendedFarePkr: number;
  passengerOfferPkr: number;
  activeRequestId: string | null;
  activeRideId: string | null;
  rideStatus: string;
  pickupPin: string | null;
  selectedDriver: DriverOffer | null;
  incomingOffers: DriverOffer[];
  
  setPickup: (p: LocationPoint) => void;
  setDestination: (d: LocationPoint) => void;
  setOffer: (amt: number) => void;
  setRequestConfirmed: (requestId: string, pin: string, recFare: number) => void;
  addDriverOffer: (offer: DriverOffer) => void;
  setRideConfirmed: (rideId: string, driver: DriverOffer) => void;
  setRideStatus: (status: string) => void;
  resetTrip: () => void;
}

export const useRideStore = create<PassengerRideState>((set) => ({
  pickup: { address: "Main Market, Gulberg II, Lahore", lat: 31.5204, lng: 74.3587 },
  destination: { address: "Emporium Mall, Johar Town, Lahore", lat: 31.4697, lng: 74.2728 },
  recommendedFarePkr: 260,
  passengerOfferPkr: 250,
  activeRequestId: null,
  activeRideId: null,
  rideStatus: "idle",
  pickupPin: null,
  selectedDriver: null,
  incomingOffers: [],

  setPickup: (pickup) => set({ pickup }),
  setDestination: (destination) => set({ destination }),
  setOffer: (passengerOfferPkr) => set({ passengerOfferPkr }),
  setRequestConfirmed: (activeRequestId, pickupPin, recommendedFarePkr) => 
    set({ activeRequestId, pickupPin, recommendedFarePkr, rideStatus: "matching" }),
  addDriverOffer: (offer) => 
    set((state) => ({ incomingOffers: [offer, ...state.incomingOffers.filter(o => o.id !== offer.id)] })),
  setRideConfirmed: (activeRideId, selectedDriver) => 
    set({ activeRideId, selectedDriver, rideStatus: "driver_confirmed" }),
  setRideStatus: (rideStatus) => set({ rideStatus }),
  resetTrip: () => set({
    activeRequestId: null,
    activeRideId: null,
    rideStatus: "idle",
    pickupPin: null,
    selectedDriver: null,
    incomingOffers: []
  })
}));
