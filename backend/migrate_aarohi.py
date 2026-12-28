
import asyncio
import sys

from sqlalchemy import select
from database import AsyncSessionLocal
import models
from presets import PRESET_TEMPLATES


OLD_PROMPT_START = (
    "You are Sara, the user's caring, bubbly, affectionate, "
    "and playfully proactive girlfriend."
)


async def migrate():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(models.Persona).where(
                models.Persona.slug == "sara",
                models.Persona.name == "Sara",
                models.Persona.preset_type == "wholesome"
            )
        )

        personas = result.scalars().all()
        updated = 0
        skipped = 0

        for persona in personas:
            if not persona.system_prompt.startswith(OLD_PROMPT_START):
                print(f"Skipped custom prompt for persona ID: {persona.id}")
                skipped += 1
                continue

            persona.name = "Aarohi"
            persona.system_prompt = PRESET_TEMPLATES["wholesome"]["system_prompt"]
            persona.voice_name = "Kore"
            persona.shirt_color = "#e84395"
            updated += 1

        if updated:
            await db.commit()

        print(f"Updated: {updated}")
        print(f"Skipped: {skipped}")
        print("Conversation memory was not modified.")


if __name__ == "__main__":
    try:
        asyncio.run(migrate())
    except Exception as error:
        print("Migration failed:", str(error))
        sys.exit(1)
