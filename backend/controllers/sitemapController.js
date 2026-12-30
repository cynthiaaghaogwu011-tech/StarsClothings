const Product = require("../models/product");

const getSitemap = async (req, res) => {
  try {
    const site = "https://starzclothings.com";
    const products = await Product.find().select("_id");

    const pages = ["/", "/shop.html", "/about.html", "/contact.html"];
    const productPages = products.map((p) => `/product.html?id=${p._id}`);

    const urls = [...pages, ...productPages]
      .map((path) => `<url><loc>${site}${path}</loc></url>`)
      .join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

    res.type("application/xml").send(xml);
  } catch (error) {
    console.error(error);
    res.status(500).send("Could not create sitemap");
  }
};

module.exports = { getSitemap };