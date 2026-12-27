import random
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, Depends, APIRouter
from sqlmodel import Session, select
from passlib.context import CryptContext

from database import get_session
from models import OTPVerification, UserData
from dependencies import create_token

router = APIRouter(prefix="/auth", tags=["Auth"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# otp helper function
def make_otp():
    # 000000 to 999999 as string
    return f"{random.randint(0, 999999):06d}"

# register/ signup
@router.post("/register")
def register(user_name: str, email: str, password: str, first_name: str, last_name: str,
             session: Session = Depends(get_session)):
    # if email already exists
    existing = session.exec(select(UserData).where(UserData.email == email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    existing_name = session.exec(
        select(UserData).where(UserData.user_name == user_name)
    ).first()

    if existing_name:
        raise HTTPException(status_code=400, detail="Username already taken")

    # hash password
    hashed = pwd_context.hash(password)

    # create user, but not verified yet
    user = UserData(
        user_name=user_name,
        email=email,
        hash_password=hashed,
        first_name=first_name,
        last_name=last_name,
        is_verified=False,
    )

    session.add(user)
    session.commit()

    otp_code = make_otp()
    otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )
    session.add(otp)
    session.commit()

    # for temporary verification
    print(f"OTP code for {email} is {otp_code}")

    return {"Message": "OTP sent to email, please verify", "otp for testing": otp_code}

# verify otp
@router.post("/verify-otp")
def verify_otp(
        email:str,
        otp_code: str,
        session: Session = Depends(get_session)
):
    otp = session.exec(select(OTPVerification)
                       .where(OTPVerification.email == email)
                       .where(OTPVerification.is_used == False)
                       .order_by(OTPVerification.otp_id.desc())).first()

    if not otp:
        raise HTTPException(status_code=400, detail="No OTP found, please resend")

    if otp.otp_code != otp_code:
        raise HTTPException(status_code=400, detail="Wrong OTP")

    if datetime.now(timezone.utc) > otp.expires_at:
        raise HTTPException(status_code=400, detail="OTP expired, please resend")

    # mark OTP used
    otp.is_used = True
    session.add(otp)

    user = session.exec(select(UserData).where(UserData.email == email)).first()
    user.is_verified = True
    session.add(user)

    session.commit()

    return{"message": "Email verified, now you can login"}

# resent OTP
@router.post("/resend-otp")
def resend_otp(email: str, session: Session = Depends(get_session)):
    user = session.exec(select(UserData).where(UserData.email == email)).first()

    if not user:
        raise HTTPException(status_code=400, detail="User Not Found")
    if user.is_verified:
        return {"message": "Already verified, please login"}

    # old OTPs become useless
    oldOtp = session.exec(select(OTPVerification)
                          .where(OTPVerification.email == email)
                          .where(OTPVerification.is_used == False)).all()
    for o in oldOtp:
        o.is_used = True
        session.add(o)

    otp_Code = make_otp()
    otp = OTPVerification(
        email=email,
        otp_code=otp_Code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )
    session.add(otp)
    session.commit()

    # sample working
    print(f"New OTP for {email} is {otp_Code}")
    return {"message": "New OTP sent", "otp_for_testing": otp_Code}

# login
@router.post("/login")
def login(
        email: str,
        password: str,
        session: Session = Depends(get_session)
):
    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User Not Found")
    if not user.is_verified:
        raise HTTPException(status_code=400, detail="Please verify OTP first")
    if user.status == "deleted":
        raise HTTPException(status_code=400, detail="Account deleted")
    if user.status == "deactivated":
        raise HTTPException(status_code=400, detail="Account deactivated")

    if not pwd_context.verify(password, user.hash_password):
        raise HTTPException(status_code=400, detail="Wrong password")

    old = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
    ).all()

    for o in old:
        o.is_used = True
        session.add(o)

    otp_code = make_otp()
    otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )

    session.add(otp)
    session.commit()

    print(f"Login OTP for {email} is {otp_code}")
    return {"message": "Password correct, OTP sent. Please verify OTP to login", "otp_for_testing": otp_code}

@router.post("/login/verify-otp")
def verify_login_otp(
        email: str,
        otp_code: str,
        session: Session = Depends(get_session)
):
    otp = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
        .order_by(OTPVerification.otp_id.desc())
    ).first()

    if not otp:
        raise HTTPException(status_code=400, detail="No OTP found, please login again")
    if otp.otp_code != otp_code:
        raise HTTPException(status_code=400, detail="Wrong OTP")
    if datetime.now(timezone.utc) > otp.expires_at:
        raise HTTPException(status_code=400, detail="OTP expired, please login again")

    otp.is_used = True
    session.add(otp)

    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()
    user.last_login_at = datetime.now(timezone.utc)
    user.updated_at = datetime.now(timezone.utc)
    session.add(user)
    session.commit()
    session.refresh(user)

    return {
        "message": f"Login Successful for {user.user_name}",
        "access_token": create_token(user),
        "token_type": "bearer",
        "user": {
            "user_id": user.user_id,
            "user_name": user.user_name,
            "email": user.email,
        },
    }

@router.post("/logout/request-otp")
def request_logout_otp(
        email: str,
        session: Session = Depends(get_session)
):
    user = session.exec(select(UserData).where(UserData.email == email)).first()

    if not user:
        raise HTTPException(status_code=400, detail="User not found")
    if not user.is_verified:
        raise HTTPException(status_code=400, detail="Please verify the account first")

    old = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
    ).all()
    for o in old:
        o.is_used = True
        session.add(o)

    otp_code = make_otp()
    otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )
    session.add(otp)
    session.commit()

    # temporary print
    print(f"Logout OTP for {email} is {otp_code}")
    return {"Message": "OTP sent to email, please verify", "otp for testing": otp_code}

@router.post("/logout/confirm")
def confirm_logout(
        email: str,
        otp_code: str,
        session: Session = Depends(get_session)
):
    otp = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
        .order_by(OTPVerification.otp_id.desc())
    ).first()

    if not otp:
        raise HTTPException(status_code=400, detail="No OTP found, please enter an OTP")
    if otp.otp_code != otp_code:
        raise HTTPException(status_code=400, detail="Wrong OTP")
    if datetime.now(timezone.utc) > otp.expires_at:
        raise HTTPException(status_code=400, detail="OTP expired, please request another otp")

    otp.is_used = True
    session.add(otp)

    user = session.exec(select(UserData).where(UserData.email == email)).first()

    if user:
        user.updated_at = datetime.now(timezone.utc)
        session.add(user)

    session.commit()

    return {"message": "Logged out successfully"}

# user wants a break, data stays, here as well 2-step verification
@router.post("/deactive/request-otp")
def request_deactive(
        email:str,
        session: Session = Depends(get_session)
):
    user = session.exec(select(UserData).where(UserData.email == email)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status == "deleted":
        raise HTTPException(status_code=400, detail="User is already deleted")

    old = session.exec(select(OTPVerification).where(OTPVerification.email == email).where(OTPVerification.is_used == False)).all()
    for o in old:
        o.is_used = True
        session.add(o)

    otp_code = make_otp()
    otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )

    session.add(otp)
    session.commit()

    print(f"Deactive OTP for {email} is {otp_code}")
    return {"message": "OTP sent to confirm deactivation", "otp_for_testing": otp_code}

@router.post("/deactivate/confirm")
def confirm_deactivate(
        email:str,
        otp_code: str,
        session: Session = Depends(get_session)
):
    otp = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
        .order_by(OTPVerification.otp_id.desc())
    ).first()

    if not otp:
        raise HTTPException(status_code=400, detail="No OTP found, please enter OTP")
    if otp.otp_code != otp_code:
        raise HTTPException(status_code=400, detail="Wrong OTP, enter the correct OTP")
    if datetime.now(timezone.utc) > otp.expires_at:
        raise HTTPException(status_code=400, detail="OTP expired, request for a new OTP")

    otp.is_used = True
    session.add(otp)

    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()
    user.status = "deactivated"
    session.add(user)
    session.commit()

    return {"message": "Account Deactivated"}

@router.post("/delete/request-otp")
def request_delete_otp(
        email: str,
        session: Session = Depends(get_session)
):
    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status == "deleted":
        raise HTTPException(status_code=400, detail="Account already deleted")

    old = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
    ).all()

    for o in old:
        o.is_used = True
        session.add(o)

    otp_code = make_otp()
    Otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        is_used=False
    )

    session.add(Otp)
    session.commit()

    print(f"Delete OTP for {email} is {otp_code}")
    # jsut for dummy testing
    return {"message": "OTP sent to email", "otp_message": otp_code}

@router.post("/delete/confirm")
def confirm_delete(
        email: str,
        otp_code: str,
        session: Session = Depends(get_session)
):
    otp = session.exec(
        select(OTPVerification)
        .where(OTPVerification.email == email)
        .where(OTPVerification.is_used == False)
        .order_by(OTPVerification.otp_id.desc())
    ).first()

    if not otp:
        raise HTTPException(status_code=400, detail="NO OTP found, please enter an OTP")
    if otp.otp_code != otp_code:
        raise HTTPException(status_code=400, detail="Wrong OTP! Enter a correct one")
    if datetime.now(timezone.utc) > otp.expires_at:
        raise HTTPException(status_code=400, detail="OTP expired, Please request a new OTP")

    otp.is_used = True
    session.add(otp)

    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()
    user.status = "deleted"
    user.deleted_at = datetime.now(timezone.utc)
    user.updated_at = datetime.now(timezone.utc)

    session.add(user)
    session.commit()

    return{"message": "The Account has been deleted successfully"}