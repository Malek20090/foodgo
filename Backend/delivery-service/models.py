from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Courier(Base):
    __tablename__ = "couriers"
    id = Column(Integer, primary_key=True)
    user_id = Column(String, unique=True)       # claim "sub" Keycloak
    name = Column(String, nullable=False)
    phone = Column(String)
    available = Column(Boolean, default=False)

class Delivery(Base):
    __tablename__ = "deliveries"
    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, unique=True, nullable=False)
    restaurant_name = Column(String, default="")
    address = Column(String, default="")
    fee = Column(Float, default=0)
    status = Column(String, default="PENDING")  # PENDING, ASSIGNED, PICKED_UP, ON_THE_WAY, DELIVERED
    courier_id = Column(Integer, ForeignKey("couriers.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    courier = relationship("Courier")