/**
 * VoltRide - Pakistan Electric Bike Ride-Hailing Platform
 * Shared TypeScript Domain Models and Types
 */

export type UserRole = 'passenger' | 'driver' | 'admin' | 'ops' | 'safety_officer';

export type DriverVerificationStatus = 
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type VehicleVerificationStatus = 
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type VehicleCategory = 
  | 'electric_motorcycle' 
  | 'electric_scooter';

export type RideStatus = 
  | 'requested'
  | 'matching'
  | 'offers_received'
  | 'driver_confirmed'
  | 'driver_arriving'
  | 'driver_arrived'
  | 'passenger_verified'
  | 'in_progress'
  | 'completed'
  | 'cancelled_by_passenger'
  | 'cancelled_by_driver'
  | 'cancelled_by_operations'
  | 'expired'
  | 'disputed';

export type OfferStatus = 
  | 'submitted'
  | 'accepted'
  | 'counteroffered'
  | 'rejected'
  | 'expired'
  | 'superseded';

export type PaymentMethod = 'cash' | 'jazzcash' | 'easypaisa' | 'wallet_balance' | 'bank_card';

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical_emergency';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface PakistanLocation extends LatLng {
  address: string;
  landmark?: string;
  city: string;
}

export interface UserProfile {
  id: string;
  phoneNumber: string;
  role: UserRole;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  language: 'en' | 'ur';
  isVerified: boolean;
  createdAt: string;
}

export interface ElectricBike {
  id: string;
  driverId: string;
  make: string;
  model: string;
  year: number;
  plateNumber: string;
  category: VehicleCategory;
  batteryType: string;
  batteryCapacityKwh: number;
  claimedRangeKm: number;
  verifiedRangeKm: number;
  verificationStatus: VehicleVerificationStatus;
  inspectionNotes?: string;
  registrationDocumentUrl?: string;
  roadworthinessCertUrl?: string;
  photoUrlFront?: string;
  photoUrlSide?: string;
  approvedAt?: string;
}

export interface DriverProfile {
  id: string;
  userId: string;
  fullName: string;
  phoneNumber: string;
  cnicMasked: string; // e.g. 35202-*******-1
  licenseNumber: string;
  licenseCategory: string;
  licenseExpiry: string;
  verificationStatus: DriverVerificationStatus;
  rejectionReason?: string;
  activeVehicleId?: string;
  activeVehicle?: ElectricBike;
  isOnline: boolean;
  currentLocation?: LatLng;
  ratingAvg: number;
  totalTripsCompleted: number;
  walletBalancePkr: number;
}

export interface FareBreakdown {
  city: string;
  currency: string;
  baseFarePkr: number;
  distanceKm: number;
  distanceRatePkr: number;
  distanceFarePkr: number;
  estimatedMinutes: number;
  timeRatePkr: number;
  timeFarePkr: number;
  minimumFarePkr: number;
  recommendedFarePkr: number;
  minPermittedFarePkr: number;
  maxPermittedFarePkr: number;
  platformCommissionPercent: number;
  estimatedDriverEarningsPkr: number;
}

export interface RideRequestPayload {
  pickup: PakistanLocation;
  destination: PakistanLocation;
  offeredFarePkr: number;
  notes?: string;
}

export interface RideOffer {
  id: string;
  rideId: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
  vehicleMake: string;
  vehicleModel: string;
  vehiclePlateMasked: string;
  offeredFarePkr: number;
  counterofferFarePkr?: number;
  driverEtaMinutes: number;
  driverDistanceKm: number;
  status: OfferStatus;
  createdAt: string;
  expiresAt: string;
}

export interface Ride {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerPhoneMasked: string;
  driverId?: string;
  driverName?: string;
  driverPhoneMasked?: string;
  vehicleId?: string;
  vehicleInfo?: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropoffAddress: string;
  dropoffLat: number;
  dropoffLng: number;
  routeDistanceKm: number;
  routeDurationMinutes: number;
  recommendedFarePkr: number;
  passengerInitialOfferPkr: number;
  finalAgreedFarePkr: number;
  platformCommissionPkr: number;
  driverNetEarningsPkr: number;
  status: RideStatus;
  pickupPin: string; // 4-digit verification code
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface DriverEarningRecord {
  rideId: string;
  date: string;
  grossFarePkr: number;
  commissionPkr: number;
  netEarningPkr: number;
  paymentMethod: PaymentMethod;
}

export interface SafetyIncidentReport {
  id: string;
  rideId: string;
  reportedByUserId: string;
  severity: IncidentSeverity;
  incidentType: 'sos_emergency' | 'harassment' | 'accident' | 'route_deviation' | 'other';
  description: string;
  driverLocation?: LatLng;
  passengerLocation?: LatLng;
  status: 'open' | 'investigating' | 'resolved' | 'escalated_to_police';
  timestamp: string;
}
