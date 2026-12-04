"""
Skills Router — CRUD API endpoints for Skills
===============================================

🎓 CONCEPT: Router (APIRouter)
   - Router ek group of related endpoints hai.
   - Jaise Express.js mein `router.get('/skills')` likhte ho.
   - FastAPI mein `APIRouter` same kaam karta hai.
   - Main app mein `app.include_router(router)` se attach hota hai.

🎓 CONCEPT: HTTP Methods
   - GET    → Data fetch karo (read)
   - POST   → Naya data create karo
   - PATCH  → Existing data update karo (partial)
   - DELETE → Data delete karo

🎓 CONCEPT: Status Codes
   - 200 → OK (success)
   - 201 → Created (naya resource bana)
   - 404 → Not Found (resource nahi mila)
   - 422 → Validation Error (galat data bheja)
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.models.skill import SkillCreate, SkillUpdate, SkillResponse
from app.db.database import (
    db_get_all_skills,
    db_create_skill,
    db_update_skill,
    db_delete_skill,
)

# prefix="/api/skills" means all routes here start with /api/skills
router = APIRouter(prefix="/api/skills", tags=["Skills"])


def _slugify(name: str) -> str:
    """Name ko URL-friendly slug mein convert karta hai.
    e.g., "Web Search" → "web-search"
    """
    import re
    slug = name.lower().strip()
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    return slug.strip("-")


@router.get("", response_model=list[SkillResponse])
async def list_skills():
    """
    GET /api/skills
    Saari skills return karta hai.

    🎓 CONCEPT: response_model
       - FastAPI automatically response ko validate karta hai.
       - Agar response ka shape SkillResponse se match nahi karta,
         toh error milega — ye bugs pakadne mein help karta hai.
    """
    return await db_get_all_skills()


@router.post("", response_model=SkillResponse, status_code=201)
async def create_skill(body: SkillCreate):
    """
    POST /api/skills
    Nayi skill create karta hai.

    🎓 CONCEPT: Request Body Validation
       - `body: SkillCreate` → FastAPI automatically request body ko
         SkillCreate model se validate karta hai.
       - Agar `name` missing ho → 422 error with clear message.
       - Tum manually validation nahi likh rahe — Pydantic handle karta hai.
    """
    now = datetime.now(timezone.utc).isoformat()
    skill = {
        "id": f"skill-{uuid.uuid4().hex[:7]}",
        "slug": _slugify(body.name),
        "name": body.name,
        "category": body.category,
        "trigger": body.trigger,
        "enabled": body.enabled,
        "usageCount": 0,
        "content": body.content,
        "createdAt": now,
        "updatedAt": now,
    }
    return await db_create_skill(skill)


@router.patch("/{skill_id}", response_model=SkillResponse)
async def update_skill(skill_id: str, body: SkillUpdate):
    """
    PATCH /api/skills/{skill_id}
    Existing skill update karta hai.

    🎓 CONCEPT: Path Parameters
       - `{skill_id}` URL mein variable part hai.
       - e.g., PATCH /api/skills/skill-abc123
       - FastAPI automatically `skill_id` ko function parameter mein daal deta hai.
    """
    patch = body.model_dump(exclude_none=True)
    if not patch:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Slug update karo agar name change hua
    if "name" in patch:
        patch["slug"] = _slugify(patch["name"])
    patch["updatedAt"] = datetime.now(timezone.utc).isoformat()

    result = await db_update_skill(skill_id, patch)
    if result is None:
        raise HTTPException(status_code=404, detail="Skill not found")
    return result


@router.delete("/{skill_id}", status_code=200)
async def delete_skill(skill_id: str):
    """
    DELETE /api/skills/{skill_id}
    Skill delete karta hai.

    🎓 CONCEPT: HTTPException
       - Jab kuch galat ho (resource na mile, unauthorized, etc.)
         toh HTTPException raise karte hain.
       - FastAPI isko proper HTTP error response mein convert karta hai.
    """
    deleted = await db_delete_skill(skill_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Skill not found")
    return {"detail": "Skill deleted"}
