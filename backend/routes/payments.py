import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import uuid
import hmac
import hashlib
import base64
import json as jsonlib
import requests
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required, role_required
from tenant import organization_id, tenant_required

payments_bp = Blueprint('payments', __name__)

KHALTI_SECRET_KEY = os.getenv('KHALTI_SECRET_KEY', '')
ESEWA_PRODUCT_CODE = os.getenv('ESEWA_PRODUCT_CODE', '')
ESEWA_SECRET = os.getenv('ESEWA_SECRET', '')
FRONTEND_URL = os.getenv('FRONTEND_URL', '')
USD_TO_NPR = float(os.getenv('USD_TO_NPR', '133.50'))

PRIVILEGED_ROLES = ('admin', 'staff', 'manager')


def to_npr(usd_amount: float) -> float:
    return round(float(usd_amount) * USD_TO_NPR, 2)


def payment_configured(*values):
    return all(value.strip() for value in values if isinstance(value, str))


def cap_sandbox_amount(amount_usd: float) -> float:
    if ESEWA_PRODUCT_CODE == 'EPAYTEST':
        return min(amount_usd, 10.0)
    return amount_usd


def send_payment_notification(payment_id, amount, method, customer_name, user_id, org_id, status='success'):
    """Send notification when a payment is made"""
    
    if status == 'success':
        title = f"Payment Received: ${amount:.2f}"
        message = f"Payment of ${amount:.2f} via {method.capitalize()} has been received from {customer_name}"
    else:
        title = f"Payment Failed: ${amount:.2f}"
        message = f"Payment of ${amount:.2f} via {method.capitalize()} from {customer_name} failed. Please try again."
    
    # Send to Admin and Staff
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
    """, (org_id,), fetchall=True)
    
    for user in admin_staff_users:
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, payment_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'payment', %s, 0, NOW())
        """, (org_id, user['id'], title, message, payment_id), commit=True)
    
    # Send to the customer who made the payment
    query("""
        INSERT INTO notifications (organization_id, user_id, title, message, type, payment_id, is_read, created_at)
        VALUES (%s, %s, %s, %s, 'payment', %s, 0, NOW())
    """, (org_id, user_id, f"Payment Confirmed", f"Your payment of ${amount:.2f} has been received. Thank you!", payment_id), commit=True)


def send_payment_status_notification(payment_id, user_id, amount, status):
    """Send notification when payment status changes"""
    title = f"Payment Status Update"
    
    if status == 'success':
        message = f"Your payment of ${amount:.2f} has been successfully processed."
    elif status == 'failed':
        message = f"Your payment of ${amount:.2f} failed. Please check your payment method and try again."
    elif status == 'pending':
        message = f"Your payment of ${amount:.2f} is being processed. You will receive confirmation soon."
    else:
        message = f"Your payment status has been updated to: {status}"
    
    query("""
        INSERT INTO notifications (user_id, title, message, type, payment_id, is_read, created_at)
        VALUES (%s, %s, %s, 'payment', %s, 0, NOW())
    """, (user_id, title, message, payment_id), commit=True)


@payments_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_all(current_user):
    org_id = organization_id(current_user)
    if current_user['role'] in PRIVILEGED_ROLES:
        items = query("SELECT * FROM payments WHERE organization_id=%s ORDER BY created_at DESC LIMIT 100", (org_id,))
        total = query("SELECT COALESCE(SUM(amount),0) AS t FROM payments WHERE organization_id=%s AND status='success'",
                      (org_id,), fetchone=True)['t']
    else:
        items = query(
            "SELECT * FROM payments WHERE organization_id=%s AND created_by=%s "
            "AND status IN ('pending','failed') ORDER BY created_at DESC",
            (org_id, current_user['id'])
        )
        total = query(
            "SELECT COALESCE(SUM(amount),0) AS t FROM payments "
            "WHERE organization_id=%s AND created_by=%s AND status='success'",
            (org_id, current_user['id']), fetchone=True
        )['t']
    return jsonify({'items': items, 'total': len(items), 'total_revenue': float(total)})


@payments_bp.route('/stats', methods=['GET'])
@token_required
@tenant_required
def stats(current_user):
    org_id = organization_id(current_user)
    if current_user['role'] in PRIVILEGED_ROLES:
        total     = query("SELECT COALESCE(SUM(amount),0) AS t FROM payments WHERE organization_id=%s AND status='success'", (org_id,), fetchone=True)['t']
        pending   = query("SELECT COALESCE(SUM(amount),0) AS t FROM payments WHERE organization_id=%s AND status='pending'", (org_id,), fetchone=True)['t']
        failed    = query("SELECT COUNT(*) AS c FROM payments WHERE organization_id=%s AND status='failed'", (org_id,), fetchone=True)['c']
        by_method = query(
            "SELECT method, COUNT(*) AS count, COALESCE(SUM(amount),0) AS total "
            "FROM payments WHERE organization_id=%s AND status='success' "
            "GROUP BY method ORDER BY total DESC",
            (org_id,)
        )
    else:
        total     = query(
            "SELECT COALESCE(SUM(amount),0) AS t FROM payments "
            "WHERE organization_id=%s AND created_by=%s AND status='success'",
            (org_id, current_user['id']), fetchone=True
        )['t']
        pending   = query(
            "SELECT COALESCE(SUM(amount),0) AS t FROM payments "
            "WHERE organization_id=%s AND created_by=%s AND status='pending'",
            (org_id, current_user['id']), fetchone=True
        )['t']
        failed    = query(
            "SELECT COUNT(*) AS c FROM payments "
            "WHERE organization_id=%s AND created_by=%s AND status='failed'",
            (org_id, current_user['id']), fetchone=True
        )['c']
        by_method = query(
            "SELECT method, COUNT(*) AS count, COALESCE(SUM(amount),0) AS total "
            "FROM payments WHERE organization_id=%s AND created_by=%s AND status='success' "
            "GROUP BY method ORDER BY total DESC",
            (org_id, current_user['id'])
        )
    return jsonify({
        'total_collected': float(total),
        'pending_amount':  float(pending),
        'failed_count':    failed,
        'by_method':       by_method
    })


@payments_bp.route('/cash', methods=['POST'])
@token_required
@tenant_required
def cash_payment(current_user):
    d = request.json
    org_id = organization_id(current_user)
    amount = float(d.get('amount', 0))
    
    if amount <= 0:
        return jsonify({'error': 'Invalid amount'}), 400
    
    txn_id = f"CASH-{uuid.uuid4().hex[:10].upper()}"
    
    payment_id = query(
        "INSERT INTO payments (organization_id, txn_id, amount, method, description, status, sale_id, order_id, created_by) "
        "VALUES (%s,%s,%s,'cash',%s,'success',%s,%s,%s)",
        (org_id, txn_id, amount, d.get('description', 'Cash payment'),
         d.get('sale_id'), d.get('order_id'), current_user['id']),
        commit=True
    )
    
    if d.get('sale_id'):
        query("UPDATE sales SET payment_status='paid' WHERE id=%s AND organization_id=%s",
              (d['sale_id'], org_id), commit=True)
    if d.get('order_id'):
        query("UPDATE orders SET payment_status='Paid' WHERE id=%s AND organization_id=%s",
              (d['order_id'], org_id), commit=True)
    
    # Send notification
    send_payment_notification(
        payment_id=payment_id,
        amount=amount,
        method='cash',
        customer_name=current_user['username'],
        user_id=current_user['id'],
        org_id=org_id,
        status='success'
    )
    
    return jsonify({
        'success': True, 
        'txn_id': txn_id, 
        'payment_id': payment_id, 
        'method': 'cash', 
        'amount': amount, 
        'message': 'Cash payment recorded'
    }), 201


@payments_bp.route('/khalti/initiate', methods=['POST'])
@token_required
@tenant_required
def khalti_initiate(current_user):
    org_id = organization_id(current_user)
    if not payment_configured(KHALTI_SECRET_KEY, FRONTEND_URL):
        return jsonify({'error': 'Khalti payment is not configured'}), 503
    d = request.json
    amount_usd = cap_sandbox_amount(float(d.get('amount', 0)))
    
    if amount_usd <= 0:
        return jsonify({'error': 'Invalid amount'}), 400
    
    amount_npr = to_npr(amount_usd)
    amount_paisa = int(amount_npr * 100)
    
    payload = {
        'return_url':         f'{FRONTEND_URL}/payment/khalti/callback',
        'website_url':        FRONTEND_URL,
        'amount':             amount_paisa,
        'purchase_order_id':  str(d.get('sale_id') or d.get('order_id') or 'SCM-001'),
        'purchase_order_name': d.get('description', 'SCM Payment'),
        'customer_info': {
            'name':  d.get('customer_name', 'Customer'),
            'email': d.get('customer_email', 'c@scm.com'),
            'phone': d.get('customer_phone', '9800000000')
        }
    }
    
    try:
        res = requests.post(
            'https://a.khalti.com/api/v2/epayment/initiate/',
            json=payload,
            headers={'Authorization': f'key {KHALTI_SECRET_KEY}', 'Content-Type': 'application/json'},
            timeout=10
        )
        data = res.json()
        
        if res.status_code == 200:
            payment_id = query(
                "INSERT INTO payments (organization_id, txn_id, amount, method, description, status, sale_id, order_id, created_by) "
                "VALUES (%s,%s,%s,'khalti',%s,'pending',%s,%s,%s)",
                (org_id, data.get('pidx', ''), amount_npr, d.get('description', 'Khalti payment'),
                 d.get('sale_id'), d.get('order_id'), current_user['id']),
                commit=True
            )
            
            return jsonify({
                'success': True, 
                'payment_url': data.get('payment_url'), 
                'pidx': data.get('pidx'), 
                'amount_usd': amount_usd, 
                'amount_npr': amount_npr
            })
        
        return jsonify({'error': data.get('detail', 'Khalti failed'), 'details': data}), 400
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@payments_bp.route('/khalti/verify', methods=['POST'])
@token_required
@tenant_required
def khalti_verify(current_user):
    org_id = organization_id(current_user)
    pidx = request.json.get('pidx')
    
    if not pidx:
        return jsonify({'error': 'pidx required'}), 400
    
    try:
        res = requests.post(
            'https://a.khalti.com/api/v2/epayment/lookup/',
            json={'pidx': pidx},
            headers={'Authorization': f'key {KHALTI_SECRET_KEY}'},
            timeout=10
        )
        data = res.json()
        
        if data.get('status') == 'Completed':
            query("UPDATE payments SET status='success' WHERE organization_id=%s AND txn_id=%s",
                  (org_id, pidx), commit=True)
            p = query("SELECT * FROM payments WHERE organization_id=%s AND txn_id=%s",
                      (org_id, pidx), fetchone=True)
            
            if p:
                if p.get('sale_id'):
                    query("UPDATE sales SET payment_status='paid' WHERE id=%s AND organization_id=%s",
                          (p['sale_id'], org_id), commit=True)
                if p.get('order_id'):
                    query("UPDATE orders SET payment_status='Paid' WHERE id=%s AND organization_id=%s",
                          (p['order_id'], org_id), commit=True)
                
                # Send notification for successful payment
                send_payment_notification(
                    payment_id=p['id'],
                    amount=p['amount'],
                    method='khalti',
                    customer_name=current_user['username'],
                    user_id=current_user['id'],
                    org_id=org_id,
                    status='success'
                )
            
            return jsonify({'success': True, 'status': 'Completed'})
        
        return jsonify({'success': False, 'status': data.get('status')})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@payments_bp.route('/esewa/initiate', methods=['POST'])
@token_required
@tenant_required
def esewa_initiate(current_user):
    org_id = organization_id(current_user)
    if not payment_configured(ESEWA_PRODUCT_CODE, ESEWA_SECRET, FRONTEND_URL):
        return jsonify({'error': 'eSewa payment is not configured'}), 503
    d = request.json
    amount_usd = cap_sandbox_amount(float(d.get('amount', 0)))
    
    if amount_usd <= 0:
        return jsonify({'error': 'Invalid amount'}), 400
    
    amount_npr = to_npr(amount_usd)
    tax_amount = 0
    total_npr = round(amount_npr + tax_amount, 2)
    txn_id = f"SCM-{uuid.uuid4().hex[:8].upper()}"
    message = f"total_amount={total_npr},transaction_uuid={txn_id},product_code={ESEWA_PRODUCT_CODE}"
    signature = base64.b64encode(
        hmac.new(ESEWA_SECRET.encode(), message.encode(), hashlib.sha256).digest()
    ).decode()
    
    payment_id = query(
        "INSERT INTO payments (organization_id, txn_id, amount, method, description, status, sale_id, order_id, created_by) "
        "VALUES (%s,%s,%s,'esewa',%s,'pending',%s,%s,%s)",
        (org_id, txn_id, total_npr, d.get('description', 'eSewa payment'),
         d.get('sale_id'), d.get('order_id'), current_user['id']),
        commit=True
    )
    
    return jsonify({
        'success': True,
        'txn_id': txn_id,
        'esewa_url': 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
        'form_data': {
            'amount': str(amount_npr),
            'tax_amount': '0',
            'total_amount': str(total_npr),
            'transaction_uuid': txn_id,
            'product_code': ESEWA_PRODUCT_CODE,
            'product_service_charge': '0',
            'product_delivery_charge': '0',
            'success_url': f'{FRONTEND_URL}/payment/esewa/success',
            'failure_url': f'{FRONTEND_URL}/payment/esewa/failure',
            'signed_field_names': 'total_amount,transaction_uuid,product_code',
            'signature': signature,
        },
        'amount_usd': amount_usd,
        'amount_npr': amount_npr,
        'tax_amount': tax_amount,
        'total_npr': total_npr
    })


@payments_bp.route('/esewa/verify', methods=['POST'])
@token_required
@tenant_required
def esewa_verify(current_user):
    org_id = organization_id(current_user)
    data = request.json
    encoded = data.get('encoded_data')
    
    if encoded:
        try:
            decoded = base64.b64decode(encoded).decode()
            response_data = jsonlib.loads(decoded)
            txn_id = response_data.get('transaction_uuid')
            status = response_data.get('status')
            signed_fields = response_data.get('signed_field_names', '').split(',')
            sign_message = ','.join([f"{k}={response_data.get(k, '')}" for k in signed_fields if k != 'signature'])
            expected_sig = base64.b64encode(
                hmac.new(ESEWA_SECRET.encode(), sign_message.encode(), hashlib.sha256).digest()
            ).decode()
            
            if response_data.get('signature') != expected_sig:
                return jsonify({'error': 'Signature verification failed'}), 400
            
            if status == 'COMPLETE':
                query("UPDATE payments SET status='success' WHERE organization_id=%s AND txn_id=%s",
                      (org_id, txn_id), commit=True)
                p = query("SELECT * FROM payments WHERE organization_id=%s AND txn_id=%s",
                          (org_id, txn_id), fetchone=True)
                
                if p:
                    if p.get('sale_id'):
                        query("UPDATE sales SET payment_status='paid' WHERE id=%s AND organization_id=%s",
                              (p['sale_id'], org_id), commit=True)
                    if p.get('order_id'):
                        query("UPDATE orders SET payment_status='Paid' WHERE id=%s AND organization_id=%s",
                              (p['order_id'], org_id), commit=True)
                    
                    # Send notification for successful payment
                    send_payment_notification(
                        payment_id=p['id'],
                        amount=p['amount'],
                        method='esewa',
                        customer_name=current_user['username'],
                        user_id=current_user['id'],
                        org_id=org_id,
                        status='success'
                    )
                
                return jsonify({'success': True, 'status': 'COMPLETE', 'txn_id': txn_id})
            
            return jsonify({'success': False, 'status': status})
        
        except Exception as e:
            return jsonify({'error': f'Decode error: {str(e)}'}), 400
    
    txn_id = data.get('transaction_uuid') or data.get('txn_id')
    
    if not txn_id:
        return jsonify({'error': 'transaction_uuid required'}), 400
    
    payment = query("SELECT * FROM payments WHERE organization_id=%s AND txn_id=%s",
                    (org_id, txn_id), fetchone=True)
    
    if not payment:
        return jsonify({'error': 'Payment not found'}), 404
    
    try:
        res = requests.get(
            'https://rc.esewa.com.np/api/epay/transaction/status/',
            params={'product_code': ESEWA_PRODUCT_CODE, 'total_amount': str(payment['amount']), 'transaction_uuid': txn_id},
            timeout=10
        )
        result = res.json()
        status = result.get('status')
        
        if status == 'COMPLETE':
            query("UPDATE payments SET status='success' WHERE organization_id=%s AND txn_id=%s",
                  (org_id, txn_id), commit=True)
            
            if payment.get('sale_id'):
                query("UPDATE sales SET payment_status='paid' WHERE id=%s AND organization_id=%s",
                      (payment['sale_id'], org_id), commit=True)
            if payment.get('order_id'):
                query("UPDATE orders SET payment_status='Paid' WHERE id=%s AND organization_id=%s",
                      (payment['order_id'], org_id), commit=True)
            
            # Send notification for successful payment
            send_payment_notification(
                payment_id=payment['id'],
                amount=payment['amount'],
                method='esewa',
                customer_name=current_user['username'],
                user_id=current_user['id'],
                org_id=org_id,
                status='success'
            )
            
            return jsonify({'success': True, 'status': 'COMPLETE', 'ref_id': result.get('ref_id')})
        
        elif status in ['PENDING', 'AMBIGUOUS']:
            return jsonify({'success': False, 'status': status, 'message': 'Payment not completed yet'})
        
        elif status in ['CANCELED', 'NOT_FOUND', 'FULL_REFUND', 'PARTIAL_REFUND']:
            query("UPDATE payments SET status='failed' WHERE txn_id=%s", (txn_id,), commit=True)
            
            # Send notification for failed payment
            send_payment_notification(
                payment_id=payment['id'],
                amount=payment['amount'],
                method='esewa',
                customer_name=current_user['username'],
                user_id=current_user['id'],
                org_id=org_id,
                status='failed'
            )
            
            return jsonify({'success': False, 'status': status})
        
        return jsonify({'success': False, 'status': status})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@payments_bp.route('/stripe/create-intent', methods=['POST'])
@token_required
@tenant_required
def stripe_create_intent(current_user):
    try:
        import stripe as stripe_lib
        stripe_lib.api_key = os.getenv('STRIPE_SECRET_KEY', '')
        if not stripe_lib.api_key:
            return jsonify({'error': 'Stripe is not configured'}), 503
        org_id = organization_id(current_user)
        d = request.json
        amount_usd = float(d.get('amount', 0))
        
        if amount_usd <= 0:
            return jsonify({'error': 'Invalid amount'}), 400
        
        intent = stripe_lib.PaymentIntent.create(amount=int(amount_usd * 100), currency='usd')
        
        payment_id = query(
            "INSERT INTO payments (organization_id, txn_id, amount, method, description, status, sale_id, order_id, created_by) "
            "VALUES (%s,%s,%s,'card',%s,'pending',%s,%s,%s)",
            (org_id, intent.id, amount_usd, d.get('description', 'Stripe payment'),
             d.get('sale_id'), d.get('order_id'), current_user['id']),
            commit=True
        )
        
        return jsonify({'success': True, 'client_secret': intent.client_secret, 'intent_id': intent.id})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@payments_bp.route('/stripe/webhook', methods=['POST'])
def stripe_webhook():
    """Handle Stripe webhook for payment confirmation"""
    try:
        import stripe as stripe_lib
        payload = request.get_data(as_text=True)
        sig_header = request.headers.get('Stripe-Signature')
        webhook_secret = os.getenv('STRIPE_WEBHOOK_SECRET', '')
        if not webhook_secret:
            return jsonify({'error': 'Stripe webhook is not configured'}), 503
        event = stripe_lib.Webhook.construct_event(payload, sig_header, webhook_secret)
        
        if event.get('type') == 'payment_intent.succeeded':
            payment_intent = event['data']['object']
            intent_id = payment_intent['id']
            
            # Update payment status
            payment = query("SELECT * FROM payments WHERE txn_id=%s", (intent_id,), fetchone=True)
            
            if payment:
                org_id = payment['organization_id']
                query("UPDATE payments SET status='success' "
                      "WHERE organization_id=%s AND txn_id=%s",
                      (org_id, intent_id), commit=True)
                # Send notification
                send_payment_notification(
                    payment_id=payment['id'],
                    amount=payment['amount'],
                    method='card',
                    customer_name='Customer',
                    user_id=payment['created_by'],
                    org_id=org_id,
                    status='success'
                )
                
                if payment.get('sale_id'):
                    query("UPDATE sales SET payment_status='paid' WHERE id=%s AND organization_id=%s",
                          (payment['sale_id'], org_id), commit=True)
                if payment.get('order_id'):
                    query("UPDATE orders SET payment_status='Paid' WHERE id=%s", (payment['order_id'],), commit=True)
        
        return jsonify({'status': 'success'}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 400