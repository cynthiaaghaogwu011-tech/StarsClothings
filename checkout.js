const FEES = { "Kano": 7000, "Other northern states": 7000, "Lagos": 8000, "Within Abuja": 4500, "Rest of Nigeria": 5000 };
const locationSelect = document.getElementById("location");
const updateTotals = () => {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const fee = FEES[locationSelect.value];
    const feeEl = document.getElementById("deliveryFeeDisplay");
    const totalEl = document.getElementById("orderTotalDisplay");
    if (feeEl) feeEl.textContent = fee === undefined ? "Select a location" : `₦${fee.toLocaleString()}`;
    if (totalEl) totalEl.textContent = `₦${(subtotal + (fee || 0)).toLocaleString()}`;
};
if (locationSelect) {
    locationSelect.addEventListener("change", updateTotals);
    updateTotals();
}
const placeOrderBtn = document.getElementById("placeOrderBtn");
if (placeOrderBtn) {
    placeOrderBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        if (cart.length === 0) {
            alert("Your cart is empty.");
            return;
        }
        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.trim().replace(/[\s-()]/g, "");
        const address = document.getElementById("address").value.trim();
        const deliveryNote = document.getElementById("deliveryNote").value.trim();
        const deliverylocation = document.getElementById("location").value;

        const namePattern = /^[A-Za-z][A-Za-z\s'.-]{1,}$/;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phonePattern = /^\+?\d{7,15}$/;
        if (fullName === "" || email === "" || phone === "" || address === "") {
            showCartMessage("Please fill in all required fields.");
            return;
        }
        if (!namePattern.test(fullName) || fullName.split(/\s+/).length < 2) {
            showCartMessage("Please enter your full name (first and last name).");
            return;
        }
        if (!emailPattern.test(email)) {
            showCartMessage("Please enter a valid email address.");
            return;
        }
        if (!phonePattern.test(phone)) {
            showCartMessage("Please enter a valid phone number (you can include your country code, e.g. +234...).");
            return;
        }
        if (address.length < 10) {
            showCartMessage("Please enter your full delivery address.");
            return;
        }
        if (!deliverylocation) {
            showCartMessage("Please choose a delivery location.");
            return;
        }
        const items = cart.map(item => ({
            productId: item._id,
            name: item.name,
            price: item.price,
            image: item.images[0],
            size: item.size,
            color: item.color,
            quantity: item.quantity
        }));
        try {
            placeOrderBtn.disabled = true;
            placeOrderBtn.textContent = "Placing order...";

            const fingerprint = JSON.stringify({ fullName, email, phone, address, items, deliverylocation, deliveryNote });
            let orderNumber = null;
            if (sessionStorage.getItem("pendingFingerprint") === fingerprint) {
                orderNumber = sessionStorage.getItem("pendingOrderNumber");
            }

            if (!orderNumber) {
                const payload = { fullName, email, phone, address, items, location: deliverylocation, deliveryNote };
                const response = await fetch(`${API_BASE}/api/orders`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                if (!response.ok) {
                    const err = await response.json();
                    throw new Error(err.message || "Order failed");
                }
                const result = await response.json();
                orderNumber = result.data.orderNumber;
                sessionStorage.setItem("pendingOrderNumber", orderNumber);
                sessionStorage.setItem("pendingFingerprint", fingerprint);
            }

            placeOrderBtn.textContent = "Redirecting to payment...";
            const payResponse = await fetch(`${API_BASE}/api/payments/initialize`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderNumber })
            });
            const payResult = await payResponse.json();
            if (!payResponse.ok || !payResult.authorization_url) {
                throw new Error(payResult.message || "Could not start payment");
            }

            localStorage.setItem("orderNumber", orderNumber);
            window.location.href = payResult.authorization_url;
        } catch (error) {
            console.error("PLACE ORDER ERROR:", error);
            const known = error.message && error.message !== "Failed to fetch";
            showCartMessage(known ? error.message : "Something went wrong placing your order. Please try again.");
            placeOrderBtn.disabled = false;
            placeOrderBtn.textContent = "Place Order";
        }
    });
}

window.addEventListener("pageshow", () => {
    if (placeOrderBtn) {
        placeOrderBtn.disabled = false;
        placeOrderBtn.textContent = "Place Order";
    }
});