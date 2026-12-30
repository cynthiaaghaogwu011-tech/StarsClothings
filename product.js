//Read URL
let selectedSize = null;
let selectedColor = null;

function renderOptions(product) {
  const sizeBox = document.getElementById("sizeOptions");
  const colorBox = document.getElementById("colorOptions");
  sizeBox.innerHTML = (product.sizes || [])
    .map(
      (s) =>
        `<button type="button" data-size="${s}"
            class="size-btn border border-zinc-200 bg-white hover:border-black py-3 text-[10px] tracking-widest uppercase transition-colors">${s}</button>`,
    )
    .join("");

  const colors = (product.colors || []).filter((c) => c && c.trim() !== "");
  const colorSection = colorBox.closest(".space-y-3");
  if (colors.length === 0) {
    colorSection.classList.add("hidden");
    colorBox.innerHTML = "";
  } else {
    colorSection.classList.remove("hidden");
    colorBox.innerHTML = colors
      .map((c) => {
        const valid = CSS.supports("color", c);
        const style = valid
          ? `background-color:${c}`
          : "background-color:#a1a1aa";
        return `<button type="button" data-color="${c}" title="${c}" aria-label="Color ${c}"
                class="color-btn w-6 h-6 rounded-full border border-zinc-300 hover:scale-105 transition-transform"
                style="${style}"></button>`;
      })
      .join("");
  }
}

function setSeo(product) {
    const url = `https://starzclothings.com/product.html?id=${product._id}`;
    const desc = (product.description || "").slice(0, 155);
    document.title = `${product.name} | StarzClothings`;

    const upsert = (selector, tag, attrs) => {
        let el = document.head.querySelector(selector);
        if (!el) {
            el = document.createElement(tag);
            document.head.appendChild(el);
        }
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    };
    upsert('meta[name="description"]', "meta", { name: "description", content: desc });
    upsert('link[rel="canonical"]', "link", { rel: "canonical", href: url });
    upsert('meta[property="og:title"]', "meta", { property: "og:title", content: product.name });
    upsert('meta[property="og:description"]', "meta", { property: "og:description", content: desc });
    upsert('meta[property="og:image"]', "meta", { property: "og:image", content: (product.images && product.images[0]) || "" });
    upsert('meta[property="og:url"]', "meta", { property: "og:url", content: url });

    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        image: product.images || [],
        description: product.description || "",
        category: product.category,
        offers: {
            "@type": "Offer",
            url,
            priceCurrency: "NGN",
            price: String(product.price),
            availability: product.isAvailable
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock"
        }
    });
    document.head.appendChild(ld);
}
if (document.getElementById("productName")) {
  (async function () {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");
    if (!productId) {
      alert("No product specified.");
    } else {
      const response = await fetch(`${API_BASE}/api/products/${productId}`);
      const result = await response.json();
      const product = result.data;

      //Display product
      document.getElementById("productName").textContent = product.name;
      document.getElementById("productPrice").textContent =
        "#" + product.price.toLocaleString();
      document.getElementById("productDescription").textContent =
        product.description;
      loadRecommendedProducts(product._id);
      document.getElementById("productCategory").textContent = product.category;
      setSeo(product);
      document.getElementById("main-product-image").src = product.images[0];
      const thumbnailRow = document.getElementById("thumbnail-row");
      thumbnailRow.innerHTML = "";
      product.images.forEach((imgSrc, index) => {
        const button = document.createElement("button");
        button.className =
          "thumbnail-btn aspect-square overflow-hidden " +
          (index === 0
            ? "border-2 border-black"
            : "border border-transparent hover:border-zinc-300");
        const img = document.createElement("img");
        img.src = imgSrc;
        img.alt = "View " + (index + 1);
        img.className = "w-full h-full object-cover";
        button.appendChild(img);
        button.onclick = () => changeImage(imgSrc, button);
        thumbnailRow.appendChild(button);
      });
      // Size and color options
      renderOptions(product);

      document.getElementById("sizeOptions").addEventListener("click", (e) => {
        const btn = e.target.closest(".size-btn");
        if (!btn) return;
        selectedSize = btn.dataset.size;
        document.querySelectorAll(".size-btn").forEach((b) => {
          b.classList.remove("bg-black", "text-white", "border-black");
        });
        btn.classList.add("bg-black", "text-white", "border-black");
      });

      document.getElementById("colorOptions").addEventListener("click", (e) => {
        const btn = e.target.closest(".color-btn");
        if (!btn) return;
        selectedColor = btn.dataset.color;
        document.querySelectorAll(".color-btn").forEach((b) => {
          b.classList.remove("ring-2", "ring-offset-2", "ring-black");
        });
        btn.classList.add("ring-2", "ring-offset-2", "ring-black");
        document.getElementById("colorLabel").textContent =
          "Color: " + selectedColor;
      });

      // Adds the open product to the cart. Returns true if added, false if blocked.
      const addCurrentProductToCart = (increaseIfExists) => {
        if (!selectedSize) {
          showCartMessage("Please select a size.");
          return false;
        }
        const realColors = (product.colors || []).filter(
          (c) => c && c.trim() !== "",
        );
        if (realColors.length > 0 && !selectedColor) {
          showCartMessage("Please select a color.");
          return false;
        }
        let cart = JSON.parse(localStorage.getItem("cart")) || [];
        const existingItem = cart.find(
          (item) =>
            item._id === product._id &&
            item.size === selectedSize &&
            item.color === selectedColor,
        );
        if (existingItem) {
          if (increaseIfExists) existingItem.quantity++;
        } else {
          cart.push({
            ...product,
            price: Number(product.price),
            size: selectedSize,
            color: selectedColor,
            quantity: 1,
          });
        }
        localStorage.setItem("cart", JSON.stringify(cart));
        updateCartCount();
        return true;
      };

      // Add to Cart
      document.getElementById("addToCart").addEventListener("click", () => {
        if (addCurrentProductToCart(true)) {
          showCartMessage(product.name + " added to cart!");
        }
      });

      // Buy Now
      const buyNowBtn = document.getElementById("buyNow");
      if (buyNowBtn) {
        buyNowBtn.addEventListener("click", () => {
          if (addCurrentProductToCart(false)) {
            window.location.href = "checkout.html";
          }
        });
      }
    }
  })();
}

async function loadRecommendedProducts(currentProductId) {
  try {
    const response = await fetch(`${API_BASE}/api/products`);
    const result = await response.json();
    const allProducts = result.data;
    const recommended = allProducts
      .filter((p) => p._id !== currentProductId)
      .sort(() => 0.5 - Math.random())
      .slice(0, 4);
    const recommendedGrid = document.getElementById("recommendedGrid");
    if (!recommendedGrid) return;
    recommendedGrid.innerHTML = recommended
      .map(
        (product) => `
            <div>
                <a href="product.html?id=${product._id}">
                    <div class="aspect-[3/4] bg-neutral-100 overflow-hidden mb-3">
                        <img src="${product.images?.[0] || ""}" alt="${product.name}" loading="lazy" class="w-full h-full object-cover">
                    </div>
                </a>
                <div class="space-y-1">
                    <h3 class="text-[10px] tracking-widest text-[#111111] uppercase font-light">${product.name}</h3>
                    <p class="text-[10px] tracking-widest text-zinc-500 font-light">₦${product.price.toLocaleString()}</p>
                </div>
            </div>
        `,
      )
      .join("");
  } catch (error) {
    console.error("LOAD RECOMMENDED PRODUCTS ERROR:", error);
  }
}
