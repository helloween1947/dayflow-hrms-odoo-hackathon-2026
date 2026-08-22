from sqlalchemy import Column, Integer, String
from app.database import Base


class User(Base):
    """
    SQLAlchemy ORM model for the 'users' table.
    This is the database representation — NOT the Pydantic schema.
    Pydantic schemas live in user_schema.py.
    """
    __tablename__ = "users"

    id       = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email    = Column(String, unique=True, nullable=False, index=True)
    password = Column(String, nullable=False)   # stored as bcrypt hash
    role     = Column(String, nullable=False)