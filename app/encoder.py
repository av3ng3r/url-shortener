import random
import string
from app.config import settings

ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
BASE = len(ALPHABET)

def base62_encode(num: int) -> str:
    if num == 0:
        return ALPHABET[0]
    result = []
    while num > 0:
        result.append(ALPHABET[num % BASE])
        num //= BASE
    return ''.join(reversed(result))

def base62_decode(s: str) -> int:
    result = 0
    for char in s:
        result = result * BASE + ALPHABET.index(char)
    return result

def encode_id(id: int) -> str:
    salt = int(settings.XOR_SALT)
    xored = id ^ salt

    encoded = base62_encode(xored)

    # pad with leading zeros to fixed length
    encoded = encoded.zfill(settings.SHORT_CODE_LENGTH)

    # random suffix same length
    suffix = ''.join(random.choices(ALPHABET, k=settings.SHORT_CODE_LENGTH))

    return encoded + suffix

def decode_code(code: str) -> int:
    half = len(code) // 2
    encoded_part = code[:half]
    xored = base62_decode(encoded_part)
    return xored ^ int(settings.XOR_SALT)