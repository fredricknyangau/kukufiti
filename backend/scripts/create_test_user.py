import asyncio
import sys
from pathlib import Path

# Add the app directory to the python path
sys.path.append(str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash

async def create_test_users():
    """
    Creates test users for development across different roles.
    Password for all users is: password123
    """
    print("🚀 Creating test users...")
    
    test_users = [
        {
            "email": "farmer@example.com",
            "full_name": "Farmer John",
            "role": UserRole.FARMER,
            "is_superuser": False,
            "phone_number": "+254712345678",
            "location": "Kiambu, Kenya",
        },
        {
            "email": "admin@example.com",
            "full_name": "Admin Zeal",
            "role": UserRole.ADMIN,
            "is_superuser": True,
            "phone_number": "+254700000000",
            "location": "Nairobi, Kenya",
        },
        {
            "email": "manager@example.com",
            "full_name": "Manager Mike",
            "role": UserRole.MANAGER,
            "is_superuser": False,
            "phone_number": "+254799999999",
            "location": "Nakuru, Kenya",
        }
    ]

    async with AsyncSessionLocal() as db:
        try:
            for user_data in test_users:
                # Check if user already exists
                result = await db.execute(select(User).filter(User.email == user_data["email"]))
                existing = result.scalars().first()
                
                if existing:
                    print(f"⚠️  User already exists: {user_data['email']}")
                    continue
                
                print(f"👤 Creating {user_data['role']} user: {user_data['email']}")
                user = User(
                    email=user_data["email"],
                    hashed_password=get_password_hash("password123"),
                    full_name=user_data["full_name"],
                    phone_number=user_data["phone_number"],
                    location=user_data["location"],
                    role=user_data["role"],
                    is_superuser=user_data["is_superuser"],
                    is_active=True
                )
                db.add(user)
            
            await db.commit()
            print("✅ Test users created successfully!")
            print("   Email: <any of above> | Password: password123")
            
        except Exception as e:
            await db.rollback()
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(create_test_users())
