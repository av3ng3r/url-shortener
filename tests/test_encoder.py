import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.encoder import encode_id, decode_code

def test_roundtrip_basic():
    for id in [1, 42, 1000, 99999, 1000000]:
        code = encode_id(id)
        decoded = decode_code(code)
        assert decoded == id, f"Failed for ID {id}: got {decoded}"

def test_consistent_length():
    for id in [1, 42, 1000, 99999, 1000000]:
        code = encode_id(id)
        assert len(code) == 8, f"Expected length 8, got {len(code)} for ID {id}"

def test_different_codes_same_id():
    codes = [encode_id(42) for _ in range(10)]
    # all should decode to 42
    for code in codes:
        assert decode_code(code) == 42
    # but codes should not all be identical (random suffix)
    assert len(set(codes)) > 1, "All codes are identical — random suffix not working"

def test_no_collisions():
    codes = [encode_id(i) for i in range(1000)]
    # first halves should all be unique — no XOR collisions
    first_halves = [c[:4] for c in codes]
    assert len(set(first_halves)) == 1000, "XOR collision detected"

if __name__ == "__main__":
    for id in [1, 42, 1000, 99999, 1000000]:
        code = encode_id(id)
        decoded = decode_code(code)
        print(f"ID {id:>10} → {code} → {decoded} {'OK' if decoded == id else 'FAIL'}")