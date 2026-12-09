"""rename misspelled Cabage plant type to Cabbage

The plant registry briefly shipped the key as "Cabage" (c49460f) before it was
corrected to "Cabbage". Rows saved in between still carry the old key, which the
frontend no longer recognises.

Revision ID: d4e1b9a7c3f2
Revises: c7a8f6e4d2b1
Create Date: 2026-12-09

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d4e1b9a7c3f2"
down_revision: Union[str, Sequence[str], None] = "c7a8f6e4d2b1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Rewrite the old plant key."""
    op.execute(
        sa.text("UPDATE harvests SET plant_type = 'Cabbage' WHERE plant_type = 'Cabage'")
    )


def downgrade() -> None:
    """Nothing to undo: rows that were always 'Cabbage' can't be told apart."""
