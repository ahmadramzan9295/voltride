from typing import Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.models.ride import Ride
from backend.app.models.ledger import FinancialLedgerEntry
from backend.app.models.driver import DriverProfile

class LedgerService:
    @staticmethod
    async def record_completed_ride(db: AsyncSession, ride: Ride) -> Tuple[bool, str]:
        """
        Records append-only ledger entries for:
        1. Gross agreed fare
        2. Platform commission deduction (credit to platform)
        3. Driver net earnings credit to driver wallet
        """
        fare = ride.final_agreed_fare_pkr
        commission = ride.platform_commission_pkr
        driver_net = ride.driver_net_earnings_pkr

        # 1. Driver Gross Earnings Entry
        entry_driver = FinancialLedgerEntry(
            ride_id=ride.id,
            driver_id=ride.driver_id,
            account_type="driver_earnings",
            entry_type="credit",
            amount_pkr=driver_net,
            description=f"Net earnings for ride {ride.id[:8]} (Agreed Rs. {fare:.0f} minus Commission Rs. {commission:.0f})"
        )
        db.add(entry_driver)

        # 2. Platform Commission Entry
        entry_commission = FinancialLedgerEntry(
            ride_id=ride.id,
            driver_id=ride.driver_id,
            account_type="platform_commission",
            entry_type="credit",
            amount_pkr=commission,
            description=f"Platform 10% commission on ride {ride.id[:8]}"
        )
        db.add(entry_commission)

        # 3. Update driver wallet and stats
        driver = await db.get(DriverProfile, ride.driver_id)
        if driver:
            driver.wallet_balance_pkr += driver_net
            driver.rides_completed += 1

        await db.commit()
        return True, "Ledger recorded"
