import secrets

# No 0/O or 1/I, so references can be read out over the phone.
ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


def new_reference(prefix):
    return f"{prefix}-{''.join(secrets.choice(ALPHABET) for _ in range(10))}"
