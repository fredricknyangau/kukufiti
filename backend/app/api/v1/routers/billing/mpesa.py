from datetime import datetime, timedelta, timezone

import structlog
from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.subscription import Subscription, SubscriptionStatus
from app.schemas.billing import MpesaCallbackResponse
from app.services.mpesa_service import mpesa_service

logger = structlog.get_logger(__name__)

router = APIRouter()


@router.post("/callback", response_model=MpesaCallbackResponse)
async def mpesa_callback(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Receives M-Pesa payment callbacks from Safaricom.
    """
    _log = structlog.get_logger(__name__)

    data = await request.json()
    _log.info("M-Pesa callback received", extra={"payload_keys": list(data.keys())})

    try:
        body = data.get("Body", {})
        stk_callback = body.get("stkCallback", {})

        checkout_request_id = stk_callback.get("CheckoutRequestID")
        callback_result_code = stk_callback.get("ResultCode")

        _log.info(
            "STK callback parsed",
            extra={"checkout_id": checkout_request_id, "code": callback_result_code},
        )

        if not checkout_request_id:
            _log.warning("Callback missing CheckoutRequestID - ignored")
            return {"status": "ignored", "reason": "No CheckoutRequestID"}

        verified_code: int | None = None
        try:
            query_result = await mpesa_service.query_stk_status(checkout_request_id)
            raw_code = query_result.get("ResultCode")
            verified_code = int(raw_code) if raw_code is not None else None
            _log.info("STK Query verified", extra={"verified_code": verified_code})
        except Exception as qe:
            _log.warning(
                "STK Query failed, falling back to callback result_code: %s", qe
            )
            verified_code = (
                int(callback_result_code) if callback_result_code is not None else None
            )

        payment_successful = verified_code == 0
        response = await _handle_callback_entity(
            db, checkout_request_id, payment_successful, verified_code, stk_callback
        )
        return response

    except Exception as e:
        _log.exception("Error processing M-Pesa callback: %s", e)
        return {"status": "error", "detail": "Internal processing error"}


async def _handle_callback_entity(
    db: AsyncSession,
    checkout_request_id: str,
    payment_successful: bool,
    verified_code: int | None,
    stk_callback: dict,
) -> dict:
    """Helper to process the specific entity matched by a CheckoutRequestID."""
    _log = structlog.get_logger(__name__)

    # 1. Subscription lookup
    sub_res = await db.execute(
        select(Subscription).filter(
            Subscription.checkout_request_id == checkout_request_id
        )
    )
    subscription = sub_res.scalars().first()

    from app.models.finance import Expenditure, Sale
    from app.models.inventory import InventoryItem

    # 2. Sale lookup
    sale = None
    if not subscription:
        sale_res = await db.execute(
            select(Sale).filter(Sale.checkout_request_id == checkout_request_id)
        )
        sale = sale_res.scalars().first()

    # 3. Expenditure lookup
    exp = None
    if not subscription and not sale:
        exp_res = await db.execute(
            select(Expenditure).filter(
                Expenditure.checkout_request_id == checkout_request_id
            )
        )
        exp = exp_res.scalars().first()

    res_code = verified_code
    if subscription:
        if subscription.status == SubscriptionStatus.ACTIVE:
            _log.info(
                "Subscription already active",
                extra={"ref": subscription.mpesa_reference},
            )
            res_code = 0
        else:
            if payment_successful:
                _log.info(
                    "Activating subscription",
                    extra={"ref": subscription.mpesa_reference},
                )
                subscription.status = SubscriptionStatus.ACTIVE
                subscription.start_date = datetime.now(timezone.utc)
                days = 365 if subscription.billing_period == "yearly" else 30
                subscription.end_date = datetime.now(timezone.utc) + timedelta(
                    days=days
                )
            else:
                _log.info(
                    "Payment failed for sub",
                    extra={"ref": subscription.mpesa_reference},
                )
                subscription.status = SubscriptionStatus.CANCELLED
            await db.commit()

    elif sale:
        if sale.mpesa_transaction_id:
            _log.info("Sale already confirmed", extra={"sale_id": str(sale.id)})
            res_code = 0
        else:
            if payment_successful:
                _log.info("Confirming sale payment", extra={"sale_id": str(sale.id)})
                for element in stk_callback.get("CallbackMetadata", {}).get("Item", []):
                    if element.get("Name") == "MpesaReceiptNumber":
                        sale.mpesa_transaction_id = element.get("Value")
                        break
            await db.commit()

    elif exp:
        if exp.mpesa_transaction_id:
            _log.info("Expenditure already confirmed", extra={"exp_id": str(exp.id)})
            res_code = 0
        else:
            if payment_successful:
                _log.info("Confirming supply payment", extra={"exp_id": str(exp.id)})
                for element in stk_callback.get("CallbackMetadata", {}).get("Item", []):
                    if element.get("Name") == "MpesaReceiptNumber":
                        exp.mpesa_transaction_id = element.get("Value")
                        break
                if exp.inventory_item_id and exp.quantity:
                    inv_res = await db.execute(
                        select(InventoryItem).filter(
                            InventoryItem.id == exp.inventory_item_id
                        )
                    )
                    inv_item = inv_res.scalars().first()
                    if inv_item:
                        inv_item.current_stock += exp.quantity
            await db.commit()

    else:
        _log.warning(
            "No entity matched CheckoutRequestID",
            extra={"checkout_id": checkout_request_id},
        )
        return {"status": "ignored", "reason": "No matching entity found"}

    return {"status": "processed", "result_code": res_code}
