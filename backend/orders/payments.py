"""
Payment methods offered at checkout.

To add online payment, write a class with the same attributes and add it to
METHODS. `start` runs after the order is saved and may contact the provider.
Mark the order paid only after checking the provider's signed confirmation.
"""


class CashOnDelivery:
    id = "cod"
    label = "Cash on delivery"

    def start(self, order):
        """Nothing to do: staff record the payment when the order arrives."""


METHODS = {method.id: method for method in [CashOnDelivery()]}


def label_for(method_id):
    return METHODS[method_id].label if method_id in METHODS else method_id
