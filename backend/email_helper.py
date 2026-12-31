import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

GMAIL_USER = os.getenv('GMAIL_USER', '')
GMAIL_PASSWORD = os.getenv('GMAIL_APP_PASSWORD', '')
FRONTEND_URL = os.getenv('FRONTEND_URL', '')

def send_email(to_email, subject, html_body):
    if not GMAIL_USER or not GMAIL_PASSWORD:
        print('Email error: GMAIL_USER and GMAIL_APP_PASSWORD are required')
        return False
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From']    = f'SCM System <{GMAIL_USER}>'
        msg['To']      = to_email
        msg.attach(MIMEText(html_body, 'html'))
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(GMAIL_USER, GMAIL_PASSWORD)
            smtp.sendmail(GMAIL_USER, to_email, msg.as_string())
        return True
    except Exception as e:
        print(f'Email error: {e}')
        return False

def send_verification_email(to_email, username, token):
    verify_url = f'{FRONTEND_URL}/verify-email?token={token}'
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:20px;border-radius:12px">
        <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:24px;border-radius:8px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px">SupplyChain Optimizer</h1>
            <p style="color:rgba(255,255,255,0.8);margin:8px 0 0">Email Verification</p>
        </div>
        <div style="background:#fff;padding:32px;border-radius:8px;margin-top:16px">
            <h2 style="color:#1e293b;margin:0 0 16px">Hello, {username}!</h2>
            <p style="color:#64748b;line-height:1.6">Please verify your email to activate your account.</p>
            <div style="text-align:center;margin:32px 0">
                <a href="{verify_url}" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:16px">Verify Email</a>
            </div>
            <p style="color:#94a3b8;font-size:13px">Link expires in <strong>24 hours</strong>.</p>
        </div>
    </div>
    """
    return send_email(to_email, 'Verify Your Email — SCM System', html)

def send_reset_link_email(to_email, username, token):
    reset_url = f'{FRONTEND_URL}/reset-password?token={token}'
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:20px;border-radius:12px">
        <div style="background:linear-gradient(135deg,#ef4444,#dc2626);padding:24px;border-radius:8px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px">SupplyChain Optimizer</h1>
            <p style="color:rgba(255,255,255,0.8);margin:8px 0 0">Password Reset</p>
        </div>
        <div style="background:#fff;padding:32px;border-radius:8px;margin-top:16px">
            <h2 style="color:#1e293b;margin:0 0 16px">Reset Password, {username}</h2>
            <div style="text-align:center;margin:32px 0">
                <a href="{reset_url}" style="background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:16px">Reset Password</a>
            </div>
            <p style="color:#94a3b8;font-size:13px">Link expires in <strong>1 hour</strong>.</p>
        </div>
    </div>
    """
    return send_email(to_email, 'Reset Your Password — SCM System', html)

def send_otp_email(to_email, username, otp):
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:20px;border-radius:12px">
        <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:24px;border-radius:8px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px">SupplyChain Optimizer</h1>
            <p style="color:rgba(255,255,255,0.8);margin:8px 0 0">Password Reset OTP</p>
        </div>
        <div style="background:#fff;padding:32px;border-radius:8px;margin-top:16px">
            <h2 style="color:#1e293b;margin:0 0 16px">Hello, {username}!</h2>
            <div style="text-align:center;margin:32px 0">
                <div style="background:#fef3c7;border:2px dashed #f59e0b;border-radius:12px;padding:24px;display:inline-block">
                    <span style="font-size:48px;font-weight:900;color:#d97706;letter-spacing:16px">{otp}</span>
                </div>
            </div>
            <p style="color:#94a3b8;font-size:13px;text-align:center">Expires in <strong>15 minutes</strong>.</p>
        </div>
    </div>
    """
    return send_email(to_email, 'Your OTP Code — SCM System', html)