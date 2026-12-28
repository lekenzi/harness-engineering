"""The bakery's checkout. It has one bug on purpose.

    python3 shop.py 50 CAKE10

CAKE10 should take 10 percent off, so a $50 cake should cost $45.
"""
import sys


def total(price, code):
    if code == "CAKE10":
        return price - 10
    return price


if __name__ == "__main__":
    price = float(sys.argv[1])
    code = sys.argv[2] if len(sys.argv) > 2 else ""
    print(f"You pay ${total(price, code):.2f}")
