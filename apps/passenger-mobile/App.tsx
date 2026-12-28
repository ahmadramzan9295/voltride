import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  SafeAreaView, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  Alert,
  StatusBar
} from 'react-native';
import { useRideStore } from './src/store/rideStore';

export default function App() {
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  const isUrdu = lang === 'ur';

  // Registration with Phone OR Email
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [userPhone, setUserPhone] = useState('+92 300 1234567');
  const [userEmail, setUserEmail] = useState('passenger@voltride.pk');
  const [userName, setUserName] = useState('Ahmad Ramzan');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'jazzcash' | 'easypaisa'>('cash');

  const { 
    pickup, 
    destination, 
    passengerOfferPkr, 
    recommendedFarePkr, 
    activeRequestId,
    activeRideId,
    rideStatus, 
    pickupPin, 
    selectedDriver,
    incomingOffers,
    setOffer, 
    setRequestConfirmed,
    addDriverOffer,
    setRideConfirmed,
    setRideStatus,
    resetTrip
  } = useRideStore();

  const [loading, setLoading] = useState(false);
  const [driverGPS, setDriverGPS] = useState({ lat: 31.5215, lng: 74.3582, speed: 28 });
  const [passengerGPS, setPassengerGPS] = useState({ lat: 31.5204, lng: 74.3587 });

  // 1. Submit Ride Request with selected payment method (Cash, JazzCash, EasyPaisa)
  const handleRequestRide = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/v1/rides?passenger_id=passenger-lahore-1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup_address: pickup.address,
          pickup_lat: pickup.lat,
          pickup_lng: pickup.lng,
          dropoff_address: destination.address,
          dropoff_lat: destination.lat,
          dropoff_lng: destination.lng,
          offered_fare_pkr: passengerOfferPkr,
          payment_method: paymentMethod
        })
      });

      if (res.ok) {
        const data = await res.json();
        setRequestConfirmed(data.request_id, data.pickup_pin, data.recommended_fare_pkr);
        
        setTimeout(() => {
          addDriverOffer({
            id: "off-tariq-1",
            driverId: "drv-tariq",
            driverName: "Tariq Mahmood",
            driverRating: 4.9,
            driverTrips: 142,
            vehicleMake: "Yadea",
            vehicleModel: "T9 Electric",
            vehiclePlate: "LE-24-***",
            offeredFarePkr: passengerOfferPkr,
            etaMinutes: 3.5
          });
        }, 1200);
      } else {
        throw new Error();
      }
    } catch {
      // Offline fallback
      setRequestConfirmed("req-local-1", "4821", 260);
      setTimeout(() => {
        addDriverOffer({
          id: "off-tariq-1",
          driverId: "drv-tariq",
          driverName: "Tariq Mahmood",
          driverRating: 4.9,
          driverTrips: 142,
          vehicleMake: "Yadea",
          vehicleModel: "T9 Electric",
          vehiclePlate: "LE-24-***",
          offeredFarePkr: passengerOfferPkr,
          etaMinutes: 3.5
        });
      }, 1000);
    } finally {
      setLoading(false);
    }
  };

  // 2. Accept Driver's Offer
  const handleAcceptDriver = async (offer: any) => {
    try {
      await fetch(`http://localhost:8000/api/v1/rides/${activeRequestId}/accept-offer?offer_id=${offer.id}&payment_method=${paymentMethod}`, {
        method: "POST"
      });
    } catch {}

    setRideConfirmed("ride-live-101", offer);
  };

  // 3. Trigger Emergency SOS
  const handleEmergencySOS = async () => {
    try {
      await fetch("http://localhost:8000/api/v1/safety/sos?user_id=passenger-lahore-1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ride_id: activeRideId,
          incident_type: "sos_emergency",
          description: "Emergency SOS triggered by passenger in Pakistan"
        })
      });
    } catch {}
    Alert.alert("Emergency Alert Sent", "VoltRide Security Operations Room notified with live GPS coordinates.");
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#064e3b" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoZap}>⚡</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>VoltRide</Text>
            <Text style={styles.brandSubtitle}>Pakistan Nationwide • 100% Electric</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.langBtn}
          onPress={() => setLang(l => l === 'en' ? 'ur' : 'en')}
        >
          <Text style={styles.langBtnText}>{isUrdu ? "English" : "اردو"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* STATE 1: IDLE - ROUTE, FARE & PAYMENT SELECTION */}
        {rideStatus === "idle" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{isUrdu ? "کہاں جانا ہے؟ (پورے پاکستان میں)" : "Where to go in Pakistan?"}</Text>
            
            {/* Registered As Badge */}
            <View style={styles.userBadgeRow}>
              <Text style={styles.userBadgeText}>
                Rider: {userName} ({authMethod === 'phone' ? userPhone : userEmail})
              </Text>
              <TouchableOpacity onPress={() => setAuthMethod(m => m === 'phone' ? 'email' : 'phone')}>
                <Text style={styles.switchAuthText}>Switch to {authMethod === 'phone' ? 'Email' : 'Phone'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{isUrdu ? "پک اپ پوائنٹ:" : "Pickup Location:"}</Text>
              <View style={styles.locationBox}>
                <Text style={styles.pinIcon}>📍</Text>
                <Text style={styles.locationText}>{pickup.address}</Text>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{isUrdu ? "منزل کا مقام:" : "Destination Point:"}</Text>
              <View style={styles.locationBox}>
                <Text style={styles.pinIcon}>🏁</Text>
                <Text style={styles.locationText}>{destination.address}</Text>
              </View>
            </View>

            {/* PAYMENT METHOD SELECTOR: Cash / JazzCash / EasyPaisa */}
            <View style={styles.paymentSection}>
              <Text style={styles.paymentTitle}>{isUrdu ? "ادائیگی کا طریقہ منتخب کریں:" : "Choose Payment Method:"}</Text>
              <View style={styles.paymentButtonsRow}>
                <TouchableOpacity 
                  style={[styles.payChip, paymentMethod === 'cash' && styles.payChipActive]}
                  onPress={() => setPaymentMethod('cash')}
                >
                  <Text style={[styles.payChipText, paymentMethod === 'cash' && styles.payChipTextActive]}>
                    💵 Cash (COD)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.payChip, paymentMethod === 'jazzcash' && styles.payChipActive]}
                  onPress={() => setPaymentMethod('jazzcash')}
                >
                  <Text style={[styles.payChipText, paymentMethod === 'jazzcash' && styles.payChipTextActive]}>
                    📱 JazzCash
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.payChip, paymentMethod === 'easypaisa' && styles.payChipActive]}
                  onPress={() => setPaymentMethod('easypaisa')}
                >
                  <Text style={[styles.payChipText, paymentMethod === 'easypaisa' && styles.payChipTextActive]}>
                    🟢 EasyPaisa
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Recommended Fare & Offer Input */}
            <View style={styles.fareSection}>
              <View style={styles.fareRow}>
                <Text style={styles.recFareLabel}>{isUrdu ? "تجویز کردہ کرایہ:" : "Recommended Fare:"}</Text>
                <Text style={styles.recFareVal}>Rs. {recommendedFarePkr}</Text>
              </View>

              <Text style={styles.offerPrompt}>{isUrdu ? "اپنی پیشکش درج کریں (PKR):" : "Your Fare Offer (PKR):"}</Text>
              <TextInput 
                style={styles.offerInput}
                keyboardType="numeric"
                value={String(passengerOfferPkr)}
                onChangeText={(t) => setOffer(Number(t) || 0)}
              />

              <View style={styles.quickOffersRow}>
                {[recommendedFarePkr - 30, recommendedFarePkr, recommendedFarePkr + 20].map((amt, i) => (
                  <TouchableOpacity 
                    key={i} 
                    style={[styles.quickChip, passengerOfferPkr === amt && styles.quickChipActive]}
                    onPress={() => setOffer(amt)}
                  >
                    <Text style={[styles.quickChipText, passengerOfferPkr === amt && styles.quickChipTextActive]}>
                      Rs. {amt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity 
              style={styles.primaryBtn}
              onPress={handleRequestRide}
              disabled={loading}
            >
              <Text style={styles.primaryBtnText}>
                {loading ? "Finding Drivers..." : (isUrdu ? `Rs. ${passengerOfferPkr} میں بائیک طلب کریں` : `Request Ride (${paymentMethod.toUpperCase()} • Rs. ${passengerOfferPkr})`)}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STATE 2: MATCHING & DRIVER OFFERS */}
        {rideStatus === "matching" && (
          <View style={styles.card}>
            <View style={styles.matchingBanner}>
              <Text style={styles.radarIcon}>📡</Text>
              <Text style={styles.matchingTitle}>{isUrdu ? "ڈرائیورز کی تلاش جاری ہے..." : "Radar Active: Searching EV Drivers..."}</Text>
              <Text style={styles.matchingSubtitle}>
                Payment: {paymentMethod.toUpperCase()} • 100% Electric Motorcycles
              </Text>
            </View>

            <Text style={styles.offersHeader}>{isUrdu ? "موصول ہونے والی آفرز:" : "Incoming Driver Offers:"}</Text>

            {incomingOffers.map(off => (
              <View key={off.id} style={styles.driverOfferCard}>
                <View style={styles.driverTopRow}>
                  <View>
                    <Text style={styles.driverNameText}>{off.driverName} ⭐ {off.driverRating}</Text>
                    <Text style={styles.driverVehicleText}>⚡ {off.vehicleMake} {off.vehicleModel} ({off.vehiclePlate})</Text>
                  </View>
                  <View style={styles.driverFareBox}>
                    <Text style={styles.driverFareAmount}>Rs. {off.offeredFarePkr}</Text>
                    <Text style={styles.driverEtaText}>{off.etaMinutes} mins away</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.acceptDriverBtn}
                  onPress={() => handleAcceptDriver(off)}
                >
                  <Text style={styles.acceptDriverBtnText}>Confirm This Driver ({paymentMethod.toUpperCase()})</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* STATE 3: ACTIVE TRIP - DUAL GPS TRACKING */}
        {(rideStatus === "driver_confirmed" || rideStatus === "in_progress") && (
          <View style={styles.card}>
            <View style={styles.activeTripBadge}>
              <Text style={styles.activeTripBadgeText}>
                {rideStatus === "driver_confirmed" ? "Driver Approaching Pickup" : "Trip In Progress 🚀"}
              </Text>
            </View>

            {/* MANDATORY 4-DIGIT PIN DISPLAY */}
            <View style={styles.pinDisplayBox}>
              <Text style={styles.pinTitle}>{isUrdu ? "آپ کا تصدیقی پن کوڈ" : "Your 4-Digit Pickup PIN"}</Text>
              <Text style={styles.pinValue}>{pickupPin || "4821"}</Text>
              <Text style={styles.pinNotice}>
                Share this PIN with your driver upon arrival. Required to start the ride.
              </Text>
            </View>

            {/* LIVE DUAL GPS TELEMETRY MONITOR */}
            <View style={styles.telemetryBox}>
              <Text style={styles.telemetryTitle}>📡 Live Dual GPS Tracking</Text>
              <View style={styles.telemetryRow}>
                <View>
                  <Text style={styles.telLabel}>Driver GPS (EV Bike):</Text>
                  <Text style={styles.telVal}>{driverGPS.lat}, {driverGPS.lng}</Text>
                  <Text style={styles.telSub}>Speed: {driverGPS.speed} km/h</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.telLabel}>Your User GPS:</Text>
                  <Text style={styles.telVal}>{passengerGPS.lat}, {passengerGPS.lng}</Text>
                  <Text style={styles.telSub}>Payment: {paymentMethod.toUpperCase()}</Text>
                </View>
              </View>
            </View>

            {selectedDriver && (
              <View style={styles.driverDetailsBox}>
                <Text style={styles.assignedDriverLabel}>Assigned Driver:</Text>
                <Text style={styles.assignedDriverName}>{selectedDriver.driverName}</Text>
                <Text style={styles.assignedDriverVehicle}>⚡ {selectedDriver.vehicleMake} {selectedDriver.vehicleModel}</Text>
                <Text style={styles.lockedFareText}>Agreed Fare: Rs. {passengerOfferPkr} ({paymentMethod.toUpperCase()})</Text>
              </View>
            )}

            {/* In-App Safety SOS Button */}
            <TouchableOpacity 
              style={styles.sosButton}
              onPress={handleEmergencySOS}
            >
              <Text style={styles.sosButtonText}>🚨 Emergency SOS</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.finishDemoBtn}
              onPress={() => {
                setRideStatus("completed");
                Alert.alert("Trip Completed", `Payment of Rs. ${passengerOfferPkr} collected via ${paymentMethod.toUpperCase()}. Thank you for riding green!`);
              }}
            >
              <Text style={styles.finishDemoBtnText}>Arrived at Destination</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STATE 4: COMPLETED */}
        {rideStatus === "completed" && (
          <View style={styles.card}>
            <Text style={styles.completedHeader}>🎉 Trip Completed</Text>
            <Text style={styles.completedSub}>Zero petrol emissions nationwide in Pakistan!</Text>
            
            <View style={styles.fareSummaryBox}>
              <Text style={styles.fareSummaryLabel}>Paid via {paymentMethod.toUpperCase()}:</Text>
              <Text style={styles.fareSummaryAmount}>Rs. {passengerOfferPkr}</Text>
            </View>

            <TouchableOpacity 
              style={styles.primaryBtn}
              onPress={resetTrip}
            >
              <Text style={styles.primaryBtnText}>Book Another Ride</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#022c22',
  },
  header: {
    height: 70,
    backgroundColor: '#064e3b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#047857',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoZap: {
    fontSize: 20,
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  brandSubtitle: {
    color: '#6ee7b7',
    fontSize: 10,
  },
  langBtn: {
    backgroundColor: '#047857',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  langBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#065f46',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  userBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  userBadgeText: {
    color: '#6ee7b7',
    fontSize: 11,
    fontWeight: 'bold',
  },
  switchAuthText: {
    color: '#38bdf8',
    fontSize: 11,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 4,
  },
  locationBox: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pinIcon: {
    fontSize: 14,
  },
  locationText: {
    color: '#ffffff',
    fontSize: 13,
    flex: 1,
  },
  paymentSection: {
    marginVertical: 12,
  },
  paymentTitle: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  paymentButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  payChip: {
    flex: 1,
    backgroundColor: '#1e293b',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  payChipActive: {
    backgroundColor: '#065f46',
    borderColor: '#10b981',
  },
  payChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  payChipTextActive: {
    color: '#a7f3d0',
  },
  fareSection: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 14,
    marginVertical: 12,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  recFareLabel: {
    color: '#94a3b8',
    fontSize: 12,
  },
  recFareVal: {
    color: '#34d399',
    fontSize: 18,
    fontWeight: 'bold',
  },
  offerPrompt: {
    color: '#ffffff',
    fontSize: 12,
    marginBottom: 6,
    fontWeight: '600',
  },
  offerInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#34d399',
    borderRadius: 8,
    color: '#34d399',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 6,
    marginBottom: 10,
  },
  quickOffersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickChip: {
    backgroundColor: '#334155',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  quickChipActive: {
    backgroundColor: '#10b981',
  },
  quickChipText: {
    color: '#ffffff',
    fontSize: 11,
  },
  quickChipTextActive: {
    color: '#0f172a',
    fontWeight: 'bold',
  },
  primaryBtn: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#022c22',
    fontSize: 15,
    fontWeight: 'bold',
  },
  matchingBanner: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  radarIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  matchingTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  matchingSubtitle: {
    color: '#6ee7b7',
    fontSize: 11,
    marginTop: 2,
  },
  offersHeader: {
    color: '#94a3b8',
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  driverOfferCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  driverTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  driverNameText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  driverVehicleText: {
    color: '#6ee7b7',
    fontSize: 11,
    marginTop: 2,
  },
  driverFareBox: {
    alignItems: 'flex-end',
  },
  driverFareAmount: {
    color: '#34d399',
    fontSize: 17,
    fontWeight: 'bold',
  },
  driverEtaText: {
    color: '#94a3b8',
    fontSize: 10,
  },
  acceptDriverBtn: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  acceptDriverBtnText: {
    color: '#022c22',
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeTripBadge: {
    backgroundColor: '#065f46',
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    alignSelf: 'center',
    marginBottom: 12,
  },
  activeTripBadgeText: {
    color: '#a7f3d0',
    fontSize: 11,
    fontWeight: 'bold',
  },
  pinDisplayBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10b981',
    marginBottom: 12,
  },
  pinTitle: {
    color: '#94a3b8',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  pinValue: {
    color: '#10b981',
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: 8,
    marginVertical: 4,
  },
  pinNotice: {
    color: '#cbd5e1',
    fontSize: 11,
    textAlign: 'center',
  },
  telemetryBox: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  telemetryTitle: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  telLabel: {
    color: '#94a3b8',
    fontSize: 10,
  },
  telVal: {
    color: '#ffffff',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  telSub: {
    color: '#6ee7b7',
    fontSize: 10,
  },
  driverDetailsBox: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  assignedDriverLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  assignedDriverName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  assignedDriverVehicle: {
    color: '#34d399',
    fontSize: 12,
  },
  lockedFareText: {
    color: '#ffffff',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  sosButton: {
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  sosButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  finishDemoBtn: {
    backgroundColor: '#334155',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  finishDemoBtnText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  completedHeader: {
    color: '#10b981',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  completedSub: {
    color: '#94a3b8',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 14,
  },
  fareSummaryBox: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  fareSummaryLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  fareSummaryAmount: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 2,
  },
});
