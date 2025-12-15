"""
Consent Database Models (minimal PII)

Only stores session_id and signature in a separate database.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, DateTime, Text, Index
from sqlalchemy.orm import declarative_base

# Separate base for consent database
ConsentBase = declarative_base()


class ConsentSignature(ConsentBase):
    """
    Stores participant signature keyed by the main DB session_id.
    """
    __tablename__ = "consent_signatures"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, nullable=False, index=True, unique=True)
    signature = Column(Text, nullable=False)  # allow long base64 payloads

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False, onupdate=datetime.utcnow)

    __table_args__ = (
        Index('idx_consent_session_unique', 'session_id', unique=True),
    )
