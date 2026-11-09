//read the cart 
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");

let cart = JSON.parse(localStorage.getItem("cart")) || [];
//display the items
function displayCart() {
    if (!cartItems || !cartTotal) {
        return;
    }
    cartItems.innerHTML = "";
    let total = 0;
    cart.forEach((item, index) => {
        const price = Number(item.price);
        total += price * Number(item.quantity);
        cartItems.innerHTML += `
            <div class="flex items-center gap-6 bg-white p-4 rounded-lg shadow mb-4">
                <img src="${item.images[0] || ' '}" class="w-24 h-24 object-cover rounded">
                <div class="flex-1">
                    <h2 class="text-xl font-bold">${item.name}</h2>
                    <p class="text-sm text-zinc-500">Size: ${item.size || "-"} | Color: ${item.color || "-"}</p>
                    <p>#${price.toLocaleString()}</p>
                    <div class="flex items-center gap-3 mt-2">
                        <button onclick="changeQuantity(${index}, -1)" class="px-3 py-1 border rounded hover:bg-zinc-100">−</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeQuantity(${index}, 1)" class="px-3 py-1 border rounded hover:bg-zinc-100">+</button>
                    </div>
                </div>
                <button
                    onclick="removeItem(${index})"
                    class="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
                    Remove
                </button>
            </div>
        `;
    });
    cartTotal.textContent = "#" + total.toLocaleString();
}
function changeQuantity(index, delta) {
    const item = cart[index];
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
        cart.splice(index, 1);
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCart();
    updateCartCount();
}

function removeItem(index) {
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCart();
    updateCartCount();
}
if (document.getElementById("cartItems")) {
    displayCart();
}
updateCartCount();
function showCartMessage(message) {
    const cartMessage = document.getElementById("cartMessage");
    if (!cartMessage) return;
    cartMessage.textContent = message;
    // Show popup
    cartMessage.classList.remove("hidden", "opacity-0", "translate-y-[-20px]");
    cartMessage.classList.add("opacity-100", "translate-y-0");
    // Hide after 2 seconds
    setTimeout(() => {
        cartMessage.classList.remove("opacity-100", "translate-y-0");
        cartMessage.classList.add("hidden", "opacity-0", "translate-y-[-20px]");
    }, 2000);
}

//UpdateCartCount()
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const cartCount = document.getElementById("cartCountBadge");
    if (cartCount) {
        cartCount.textContent = totalItems;
    }
}
updateCartCount();
//This code makes the button only work when input field is filled correctly (4 some reason it doesnt move from cart.)
const checkoutBtn = document.getElementById("checkoutBtn");
if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        if (cart.length === 0) {
            showCartMessage("Your cart is empty.");
            return;
        }
        window.location.href = "checkout.html";
    });
}
document.querySelectorAll(".search-form").forEach(form => {
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const term = form.querySelector(".search-input").value.trim();
        window.location.href = term
            ? `shop.html?search=${encodeURIComponent(term)}`
            : "shop.html";
    });
});