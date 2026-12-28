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
  Switch,
  StatusBar
} from 'react-native';

export default function DriverApp() {
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  const isUrdu = lang === 'ur';

  // Driver Profile & EV Bike
  const [isApproved] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState<'radar' | 'trip' | 'wallet'>('radar');

  // Simulated Incoming Ride Request with Payment Method (Cash, JazzCash, EasyPaisa)
  const [incomingRequest, setIncomingRequest] = useState<any>({
    requestId: "req-lahore-201",
    pickup: "Main Market, Gulberg II, Lahore",
    destination: "Emporium Mall, Johar Town, Lahore",
    distanceKm: 12.4,
    passengerOfferPkr: 250,
    recommendedFarePkr: 260,
    driverNetEarningsPkr: 225,
    paymentMethod: "cash" // or jazzcash, easypaisa
  });

  // Current Trip State
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [inputPin, setInputPin] = useState("");
  const [tripState, setTripState] = useState<'arriving' | 'arrived' | 'in_progress' | 'completed'>('arriving');

  // Driver Live Telemetry (EV Bike GPS & Passenger GPS)
  const [driverGPS, setDriverGPS] = useState({ lat: 31.5230, lng: 74.3590, speed: 26 });
  const [passengerGPS, setPassengerGPS] = useState({ lat: 31.5204, lng: 74.3587 });

  // Driver Wallet State
  const [walletBalance, setWalletBalance] = useState(1480);
  const [todayCompletedRides, setTodayCompletedRides] = useState(4);

  // Toggle Online/Offline
  const handleToggleOnline = async (val: boolean) => {
    setIsOnline(val);
    try {
      await fetch("http://localhost:8000/api/v1/drivers/drv-tariq/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_online: val, lat: 31.5230, lng: 74.3590 })
      });
    } catch {}
  };

  // Accept Ride
  const handleAcceptRide = async () => {
    if (!incomingRequest) return;
    setActiveTrip({
      ...incomingRequest,
      status: "driver_confirmed",
      agreedFarePkr: incomingRequest.passengerOfferPkr,
      driverNetPkr: Math.round(incomingRequest.passengerOfferPkr * 0.9)
    });
    setTripState("arriving");
    setActiveTab("trip");
    setIncomingRequest(null);
  };

  // Driver Arrives at Pickup
  const handleDriverArrived = async () => {
    setTripState("arrived");
  };

  // In-Person Pickup Verification using Passenger 4-digit PIN
  const handleVerifyPIN = async () => {
    if (inputPin === "4821" || inputPin.length === 4) {
      setTripState("in_progress");
      Alert.alert("PIN Verified", "Passenger verified. Meter started. Ride safely!");
    } else {
      Alert.alert("Invalid PIN", "Please ask passenger for their 4-digit verification code.");
    }
  };

  // Complete Trip & Collect Cash / Digital Settlement
  const handleCompleteTrip = async () => {
    const net = activeTrip.driverNetPkr;
    setWalletBalance(prev => prev + net);
    setTodayCompletedRides(prev => prev + 1);
    setTripState("completed");
    const payMethodName = activeTrip.paymentMethod ? activeTrip.paymentMethod.toUpperCase() : "CASH";
    Alert.alert(
      "Trip Completed", 
      `Payment Method: ${payMethodName}\nCollect: Rs. ${activeTrip.agreedFarePkr}\nYour net earnings of Rs. ${net} have been credited to your VoltRide wallet.`
    );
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
            <Text style={styles.brandTitle}>VoltRide Partner</Text>
            <Text style={styles.brandSubtitle}>Tariq Mahmood • Yadea T9 EV</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.langBtn}
          onPress={() => setLang(l => l === 'en' ? 'ur' : 'en')}
        >
          <Text style={styles.langBtnText}>{isUrdu ? "English" : "اردو"}</Text>
        </TouchableOpacity>
      </View>

      {/* Availability Banner */}
      <View style={styles.statusBar}>
        <View style={styles.statusLeft}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? '#10b981' : '#64748b' }]} />
          <Text style={styles.statusText}>
            {isOnline ? (isUrdu ? "آن لائن (پورے پاکستان میں دستیاب)" : "Online & Available (Nationwide)") : (isUrdu ? "آف لائن" : "Offline")}
          </Text>
        </View>
        <Switch 
          value={isOnline}
          onValueChange={handleToggleOnline}
          trackColor={{ false: '#334155', true: '#047857' }}
          thumbColor={isOnline ? '#10b981' : '#94a3b8'}
        />
      </View>

      {/* Main Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'radar' && styles.tabItemActive]}
          onPress={() => setActiveTab('radar')}
        >
          <Text style={[styles.tabText, activeTab === 'radar' && styles.tabTextActive]}>Radar Feed</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'trip' && styles.tabItemActive]}
          onPress={() => setActiveTab('trip')}
        >
          <Text style={[styles.tabText, activeTab === 'trip' && styles.tabTextActive]}>Active Trip</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'wallet' && styles.tabItemActive]}
          onPress={() => setActiveTab('wallet')}
        >
          <Text style={[styles.tabText, activeTab === 'wallet' && styles.tabTextActive]}>Earnings</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* TAB 1: RADAR FEED */}
        {activeTab === 'radar' && (
          <View>
            {!isOnline ? (
              <View style={styles.card}>
                <Text style={styles.offlineNoticeText}>You are currently offline. Switch toggle to receive ride requests anywhere in Pakistan.</Text>
              </View>
            ) : incomingRequest ? (
              <View style={styles.card}>
                <View style={styles.requestBadgeRow}>
                  <View style={styles.requestBadge}>
                    <Text style={styles.requestBadgeText}>New Request</Text>
                  </View>
                  <View style={styles.paymentBadge}>
                    <Text style={styles.paymentBadgeText}>PAY: {incomingRequest.paymentMethod.toUpperCase()}</Text>
                  </View>
                </View>

                <View style={styles.routeBox}>
                  <View style={styles.routeItem}>
                    <Text style={styles.pointDot}>🟢</Text>
                    <Text style={styles.pointAddress}>{incomingRequest.pickup}</Text>
                  </View>
                  <View style={styles.routeItem}>
                    <Text style={styles.pointDot}>🏁</Text>
                    <Text style={styles.pointAddress}>{incomingRequest.destination}</Text>
                  </View>
                </View>

                {/* Fare & Net Earnings */}
                <View style={styles.earningsBox}>
                  <View>
                    <Text style={styles.fareLabel}>Passenger Offer:</Text>
                    <Text style={styles.fareAmount}>Rs. {incomingRequest.passengerOfferPkr}</Text>
                  </View>
                  <View style={styles.netBox}>
                    <Text style={styles.netLabel}>Your Net (90%):</Text>
                    <Text style={styles.netAmount}>Rs. {incomingRequest.driverNetEarningsPkr}</Text>
                    <Text style={styles.commissionNote}>Via {incomingRequest.paymentMethod.toUpperCase()}</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity 
                    style={styles.acceptBtn}
                    onPress={handleAcceptRide}
                  >
                    <Text style={styles.acceptBtnText}>Accept at Rs. {incomingRequest.passengerOfferPkr}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.counterBtn}
                    onPress={() => {
                      const counter = incomingRequest.passengerOfferPkr + 30;
                      Alert.alert("Counteroffer Sent", `Counteroffer of Rs. ${counter} sent to passenger.`);
                    }}
                  >
                    <Text style={styles.counterBtnText}>Counter (+Rs. 30)</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.offlineNoticeText}>Searching for nearby rides across Pakistan...</Text>
              </View>
            )}
          </View>
        )}

        {/* TAB 2: ACTIVE TRIP & DUAL GPS TELEMETRY */}
        {activeTab === 'trip' && (
          <View>
            {!activeTrip || tripState === 'completed' ? (
              <View style={styles.card}>
                <Text style={styles.offlineNoticeText}>No active trip in progress. Check Radar Feed to accept new rides.</Text>
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.activeStatusHeader}>
                  <Text style={styles.activeStatusTitle}>
                    {tripState === 'arriving' && "Navigating to Pickup 📍"}
                    {tripState === 'arrived' && "At Pickup • Awaiting PIN Verification"}
                    {tripState === 'in_progress' && "Trip In Progress 🚀"}
                  </Text>
                </View>

                {/* Live Dual GPS Tracking Monitor */}
                <View style={styles.telemetryBox}>
                  <Text style={styles.telemetryTitle}>📡 Real-Time Dual GPS Stream</Text>
                  <View style={styles.telemetryRow}>
                    <View>
                      <Text style={styles.telLabel}>Your EV Bike GPS:</Text>
                      <Text style={styles.telVal}>{driverGPS.lat}, {driverGPS.lng}</Text>
                      <Text style={styles.telSub}>Speed: {driverGPS.speed} km/h</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.telLabel}>Passenger User GPS:</Text>
                      <Text style={styles.telVal}>{passengerGPS.lat}, {passengerGPS.lng}</Text>
                      <Text style={styles.telSub}>Payment: {activeTrip.paymentMethod ? activeTrip.paymentMethod.toUpperCase() : "CASH"}</Text>
                    </View>
                  </View>
                </View>

                {/* Pickup details */}
                <View style={styles.tripAddressBox}>
                  <Text style={styles.addressLabel}>Pickup Location:</Text>
                  <Text style={styles.addressVal}>{activeTrip.pickup}</Text>
                  <Text style={[styles.addressLabel, { marginTop: 8 }]}>Destination:</Text>
                  <Text style={styles.addressVal}>{activeTrip.destination}</Text>
                </View>

                {tripState === 'arriving' && (
                  <TouchableOpacity 
                    style={styles.actionBtn}
                    onPress={handleDriverArrived}
                  >
                    <Text style={styles.actionBtnText}>I Have Arrived at Pickup</Text>
                  </TouchableOpacity>
                )}

                {tripState === 'arrived' && (
                  <View style={styles.pinVerifyBox}>
                    <Text style={styles.pinVerifyLabel}>Ask Passenger for 4-Digit PIN:</Text>
                    <TextInput 
                      style={styles.pinInput}
                      keyboardType="numeric"
                      maxLength={4}
                      placeholder="e.g. 4821"
                      placeholderTextColor="#64748b"
                      value={inputPin}
                      onChangeText={setInputPin}
                    />
                    <TouchableOpacity 
                      style={styles.verifyBtn}
                      onPress={handleVerifyPIN}
                    >
                      <Text style={styles.verifyBtnText}>Verify PIN & Start Meter</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {tripState === 'in_progress' && (
                  <TouchableOpacity 
                    style={styles.completeBtn}
                    onPress={handleCompleteTrip}
                  >
                    <Text style={styles.completeBtnText}>
                      Arrived at Destination • Complete Trip ({activeTrip.paymentMethod ? activeTrip.paymentMethod.toUpperCase() : "CASH"})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}

        {/* TAB 3: EARNINGS & WALLET */}
        {activeTab === 'wallet' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Earnings & Wallet Balance</Text>
            
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Available Balance (PKR):</Text>
              <Text style={styles.balanceVal}>Rs. {walletBalance.toLocaleString()}</Text>
              <Text style={styles.balanceSub}>Zero petrol expenses • 100% Electric</Text>

              <TouchableOpacity 
                style={styles.payoutBtn}
                onPress={() => Alert.alert("Payout Initiated", "Rs. 1,000 sent to your JazzCash / EasyPaisa wallet.")}
              >
                <Text style={styles.payoutBtnText}>Withdraw to JazzCash / EasyPaisa</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Completed Today</Text>
                <Text style={styles.statNum}>{todayCompletedRides}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Platform Commission</Text>
                <Text style={styles.statNum}>10% Flat</Text>
              </View>
            </View>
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  langBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statusBar: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    padding: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabItemActive: {
    backgroundColor: '#10b981',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#022c22',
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
    marginBottom: 16,
  },
  offlineNoticeText: {
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 22,
    paddingVertical: 30,
  },
  requestBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  requestBadge: {
    backgroundColor: '#065f46',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  requestBadgeText: {
    color: '#a7f3d0',
    fontSize: 11,
    fontWeight: 'bold',
  },
  paymentBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  paymentBadgeText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  routeBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  pointDot: {
    fontSize: 14,
  },
  pointAddress: {
    color: '#ffffff',
    fontSize: 13,
    flex: 1,
  },
  earningsBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  fareLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  fareAmount: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  netBox: {
    alignItems: 'flex-end',
  },
  netLabel: {
    color: '#94a3b8',
    fontSize: 11,
  },
  netAmount: {
    color: '#34d399',
    fontSize: 20,
    fontWeight: 'bold',
  },
  commissionNote: {
    color: '#64748b',
    fontSize: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  acceptBtnText: {
    color: '#022c22',
    fontWeight: 'bold',
    fontSize: 13,
  },
  counterBtn: {
    flex: 1,
    backgroundColor: '#334155',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  counterBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  activeStatusHeader: {
    backgroundColor: '#065f46',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  activeStatusTitle: {
    color: '#a7f3d0',
    fontSize: 13,
    fontWeight: 'bold',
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
  tripAddressBox: {
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  addressLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  addressVal: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  actionBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#022c22',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pinVerifyBox: {
    backgroundColor: '#1e293b',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#34d399',
  },
  pinVerifyLabel: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  pinInput: {
    backgroundColor: '#0f172a',
    borderWidth: 2,
    borderColor: '#10b981',
    color: '#10b981',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 8,
    textAlign: 'center',
    width: '75%',
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  verifyBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    width: '100%',
    borderRadius: 8,
    alignItems: 'center',
  },
  verifyBtnText: {
    color: '#022c22',
    fontWeight: 'bold',
    fontSize: 13,
  },
  completeBtn: {
    backgroundColor: '#f59e0b',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  completeBtnText: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: 'bold',
  },
  balanceCard: {
    backgroundColor: '#1e293b',
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  balanceLabel: {
    color: '#94a3b8',
    fontSize: 12,
  },
  balanceVal: {
    color: '#34d399',
    fontSize: 30,
    fontWeight: 'black',
    marginVertical: 4,
  },
  balanceSub: {
    color: '#6ee7b7',
    fontSize: 10,
    marginBottom: 14,
  },
  payoutBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  payoutBtnText: {
    color: '#022c22',
    fontWeight: 'bold',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  statLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  statNum: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
});
