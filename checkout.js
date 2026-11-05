console.log("checkout.js NEW VERSION loaded");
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
        const items = cart.map(item => ({
            productId: item._id,
            name: item.name,
            price: item.price,
            image: item.images[0],
            size: item.size,
            color: item.color,
            quantity: item.quantity
        }));
        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const orderNumber = "#" + Date.now();
        try {
            placeOrderBtn.disabled = true;
            placeOrderBtn.textContent = "Placing order...";
            const payload = { fullName, email, phone, address, items };
            console.log("PAYLOAD:", JSON.stringify(payload, null, 2));
            const response = await fetch(`${API_BASE}/api/orders`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, email, phone, address, items, totalAmount, orderNumber })
            });
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.message || "Order failed");
            }
            const result = await response.json();
            localStorage.setItem("orderNumber",
            result.data.orderNumber);
            localStorage.removeItem("cart");
            window.location.href = "success.html";
        } catch (error) {
            console.error("PLACE ORDER ERROR:", error);
            showCartMessage("Something went wrong placing your order. Please try again.");
            placeOrderBtn.disabled = false;
            placeOrderBtn.textContent = "Place Order";
        }
    });
}