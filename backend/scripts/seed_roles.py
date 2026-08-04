import asyncio
import sys
from pathlib import Path

# Add the app directory to the python path
sys.path.append(str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.role import Role

async def seed_roles():
    """
    Seeds initial custom roles for the administration dashboard.
    """
    print("🛡️  Seeding custom roles...")
    
    initial_roles = [
        {
            "name": "SUPER_ADMIN",
            "description": "Unrestricted access to all system nodes and financial matrices.",
            "permissions": {
                "manage_users": True,
                "manage_resources": True,
                "view_audit": True,
                "manage_prices": True,
                "system_config": True
            }
        },
        {
            "name": "FARM_MANAGER",
            "description": "Operational authority over farm resources, stock, and staff.",
            "permissions": {
                "manage_users": False,
                "manage_resources": True,
                "view_audit": True,
                "manage_prices": True,
                "system_config": False
            }
        },
        {
            "name": "REGIONAL_OBSERVER",
            "description": "Read-only access to regional analytics and audit logs.",
            "permissions": {
                "manage_users": False,
                "manage_resources": False,
                "view_audit": True,
                "manage_prices": False,
                "system_config": False
            }
        }
    ]

    async with AsyncSessionLocal() as db:
        try:
            for role_data in initial_roles:
                # Check if role already exists
                result = await db.execute(select(Role).filter(Role.name == role_data["name"]))
                existing = result.scalars().first()
                
                if existing:
                    print(f"⚠️  Role already exists: {role_data['name']}")
                    continue
                
                print(f"🔑 Creating role: {role_data['name']}")
                role = Role(
                    name=role_data["name"],
                    description=role_data["description"],
                    permissions=role_data["permissions"]
                )
                db.add(role)
            
            await db.commit()
            print("✅ Roles seeded successfully!")
            
        except Exception as e:
            await db.rollback()
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(seed_roles())
