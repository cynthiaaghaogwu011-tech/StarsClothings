const deliveryFees = {
  "Kano": 7000,
  "Other northern states": 7000,
  "Lagos": 8000,
  "Within Abuja": 4500,
  "Rest of Nigeria": 5000
};

const getDeliveryFee = (location) => {
  if (Object.prototype.hasOwnProperty.call(deliveryFees, location)) {
    return deliveryFees[location];
  }
  return null;
};

module.exports = { deliveryFees, getDeliveryFee };