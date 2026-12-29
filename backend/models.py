from datetime import datetime, timezone
from typing import Optional, List
from sqlmodel import SQLModel, Field
from sqlalchemy import Column, table
from sqlalchemy.dialects.postgresql import JSONB

class UserData(SQLModel, table=True):
    __tablename__ = "user_data"

    user_id: Optional[int] = Field(default=None, primary_key=True)
    user_name: str
    hash_password: str
    email: str = Field(unique=True)
    first_name: str
    last_name: Optional[str] = Field(default=None)
    status: str = Field(default="active")
    created_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))
    deleted_at: Optional[datetime] = Field(default=None)
    last_login_at: Optional[datetime] = Field(default=None)
    is_verified: bool = Field(default=False)
    saved_palette_count: int = Field(default=0)

class PaletteStorage(SQLModel, table=True):
    __tablename__ = "palette_storage"

    palette_id: Optional[int] = Field(default=None, primary_key=True)
    palette_name: str
    description: Optional[str] = Field(default=None)
    color1: str
    color2: str
    color3: str
    color4: str
    color5: str
    combo_hash: Optional[str] = Field(default=None)

class Tag(SQLModel, table=True):
    __tablename__ = "tags"

    tag_id: Optional[int] = Field(default=None, primary_key=True)
    tag_name: str

class PaletteLink(SQLModel, table=True):
    __tablename__ = "palette_link"

    map_id: Optional[int] = Field(default=None, primary_key=True)
    palette_id: int = Field(foreign_key="palette_storage.palette_id")
    tag_id: int = Field(foreign_key="tags.tag_id")

class UserPaletteLink(SQLModel, table=True):
    __tablename__ = "user_palette_link"

    saved_at: Optional[datetime] = Field(default=None)
    user_id: int = Field(primary_key=True, foreign_key="user_data.user_id")
    palette_id: int = Field(primary_key=True, foreign_key="palette_storage.palette_id")

class OTPVerification(SQLModel, table=True):
    __tablename__ = "otp_verification"

    otp_id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(foreign_key="user_data.email")
    otp_code: str
    expires_at: datetime
    is_used: bool = Field(default=False)
    created_at: Optional[datetime] = Field(default_factory=lambda :datetime.now(timezone.utc))

class SubsPlan(SQLModel, table=True):
    __tablename__ = "subs_plans"

    plan_id: Optional[int] = Field(default=None, primary_key=True)
    plan_name: str
    max_collection: int
    max_palette_per_collection: int
    max_user_palettes_per_collection: int
    price_inr: int = Field(default=0)
    max_colors_per_palette: int
    max_saved_palettes: int
    allowed_image_templates: list = Field(default_factory=list, sa_column=Column(JSONB))
    allowed_design_exports: list = Field(default_factory=list, sa_column=Column(JSONB))
    allowed_file_formats: list = Field(default_factory=list, sa_column=Column(JSONB))
    max_user_palette_creation: int
    allowed_image_templates: list = Field(
        default_factory=list, sa_column=Column(JSONB, nullable=True)
    )

class Subscription(SQLModel, table=True):
    __tablename__ = "subscriptions"

    subscription_id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user_data.user_id")
    plan_id: int = Field(foreign_key="subs_plans.plan_id")
    status: str = Field(default='active')
    starts_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    # lifetime has no end
    ends_at: Optional[datetime] = Field(default=None)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Collection(SQLModel, table=True):
    __tablename__ = "collections"

    collection_id: int = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user_data.user_id")
    name: str
    description: Optional[str] = Field(default=None)
    color: List[str] = Field(default=[], sa_column=Column(JSONB))
    tags: Optional[List[str]] = Field(default=[], sa_column=Column(JSONB))
    created_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc))

class CollectionLink(SQLModel, table=True):
    __tablename__ = "collection_link"

    collection_id: int = Field(primary_key=True, foreign_key="collections.collection_id")
    palette_id: int = Field(primary_key=True, foreign_key="palette_storage.palette_id")

class Settings(SQLModel, table=True):
    __tablename__ = "settings"

    user_id: int = Field(primary_key=True, foreign_key="user_data.user_id")
    preferences: dict = Field(default={}, sa_column=Column(JSONB))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Payments(SQLModel, table=True):
    __tablename__ = "payments"

    payment_id: int = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user_data.user_id")
    subscription_id: int = Field(foreign_key="subscriptions.subscription_id")
    plan_id: int = Field(foreign_key="subs_plans.plan_id")
    plan_provider_id: str = Field(unique=True)
    provider_payment_id: str = Field(unique=True)
    provider: str
    amount_inr: int
    status: str = Field(default="created")
    type_method: str
    failure_reason: str
    raw_response: dict = Field(default={}, sa_column=Column(JSONB))
    paid_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))