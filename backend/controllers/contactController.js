const Contact = require("../models/contact.js"); //Import the mongoose Model that acts as an interface between the application and the database.
const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);

const submitContact = async (req, res) => {
    try {
        // Only take the fields the form is supposed to send; ignore anything else
        const { name, email, orderNumber, message } = req.body;
        const contact = await Contact.create({ name, email, orderNumber, message });
        res.status(201).json({
            success: true,
            message: "Contact message received successfully!",
            data: contact
        });
    } catch (error) {
        console.error("CONTACT ERROR:", error);
        res.status(500).json({
            success: false,
            message: "Failed to save contact message."
        });
    }
};
const getContacts = async (req, res) => {
    try {
      const contacts = await Contact.find().sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: contacts });
    } catch (error) {
      console.error("GET MESSAGES ERROR:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
};

const updateContactStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["new", "read", "replied"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const contact = await Contact.findByIdAndUpdate(req.params.id, { status }, { returnDocument: "after" });
    if (!contact) return res.status(404).json({ success: false, message: "Message not found" });
    res.status(200).json({ success: true, data: contact });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) return res.status(404).json({ success: false, message: "Message not found" });
    res.status(200).json({ success: true, message: "Message deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const sendReply = async (req, res) => {
  try {
    const { contactId, message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: "Reply cannot be empty" });
    }
    //Look up the recipient from the database instead of trusting an email sent from the browser
    const contact = await Contact.findById(contactId);
    if (!contact) return res.status(404).json({ success: false, message: "Message not found" });

    //Use the same Resend setup and "from" address as your createContact email
    const { error } = await resend.emails.send({
      from: "Stars Clothing <hello@mail.starzclothings.com>",
      replyTo: "starzclothings2@gmail.com",
      to: contact.email,
      subject: "Re: Your inquiry to StarsClothings",
      text: message
    });
    if (error) {
      console.error("[Resend API Error]:", error);
      return res.status(502).json({ success: false, message: "Email could not be sent" });
    }
    res.status(200).json({ success: true, message: "Reply sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to send reply" });
  }
};

module.exports = {
    submitContact,
    getContacts,
    updateContactStatus,
    deleteContact,
    sendReply
};